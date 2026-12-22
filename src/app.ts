import { placeById, PLACES } from "./atlas/anatomy";
import { type Card, cardById, cards, decks, topicById } from "./content";
import { dayKey } from "./dates";
import { buildRound, EVERYTHING, type Filter, matching, type Round, type RoundMode } from "./practice";
import { names, targetOf } from "./label";
import { type Level, levelOf } from "./progress";
import { isLearnt, quizFirst, quizRight, type Rec, review } from "./schedule";
import { buildSession, changeMode, chooseLabels, chooseQuiz, isQuiz, type Mode, type Session, type Step } from "./session";
import type { Change, Store } from "./store";
import { keepAtlas } from "./offline";
import { change as animate } from "./motion";
import { exportText, newer, readProgress } from "./transfer";

/** "session" and "done" are the day's session. "round" and "results" are the same two screens for practice. */
const SCREENS = ["today", "session", "done", "practise", "round", "results", "progress", "about", "atlas", "guides", "guide"] as const;
export type Screen = (typeof SCREENS)[number];

export type ImportResult = { brought: number; kept: number } | "newer" | null;

const stepOf = (s: Session | null): Step | null => (s && !s.finished ? (s.steps[s.pos] ?? null) : null);

/** The whole app state in one place. Screens read it and call its methods; it saves and tells them to redraw. */
export class App {
  records = new Map<string, Rec>();
  flags: string[] = [];
  session: Session | null = null;
  practice: Session | null = null;
  mode: Mode = "mixed";
  /** Kept while the app is open, so coming back from a round finds the same choices. */
  filter: Filter = EVERYTHING;
  screen: Screen = "today";
  /** What comes after the screen in the address, such as the topic of a guide. */
  args: string[] = [];
  searching = false;
  saveFailed = false;
  private listeners = new Set<() => void>();

  constructor(
    readonly store: Store,
    private readonly now: () => number = Date.now,
  ) {}

  async start() {
    const saved = await this.store.load();
    this.records = saved.records;
    this.flags = saved.flags;
    this.session = this.usable(saved.session);
    this.practice = this.usable(saved.practice);
    this.filter = this.practice?.filter ?? EVERYTHING;
    this.mode = saved.mode;
    this.saveFailed = !this.store.saves;
    addEventListener("hashchange", () => (this.screen === "atlas" && location.hash.startsWith("#/atlas") ? this.follow() : animate(() => this.follow(), null, "back")));
    // Left open overnight, the page would otherwise still show yesterday.
    document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && this.changed());
    this.follow();
  }

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  }

  private changed() {
    for (const fn of this.listeners) fn();
  }

  private save(change: Change) {
    this.store.save(change).catch((e) => {
      console.error(e);
      this.saveFailed = true;
      this.changed();
    });
  }

  get time() {
    return this.now();
  }
  get today() {
    return dayKey(this.now());
  }

  /** A saved session is only good if every card in it is still in the app. */
  private usable(s: Session | null): Session | null {
    return s && Array.isArray(s.steps) && s.steps.every((x) => (!x.id || cardById.has(x.id)) && (!x.scene || !!targetOf(x.id, x.scene))) ? s : null;
  }

  private follow() {
    const [name, ...args] = location.hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent);
    let screen = SCREENS.find((s) => s === name) ?? "today";
    if (screen === "guide" && !topicById.has(args[0] ?? "")) screen = "guides";
    if (screen === "atlas" && args[0] && !placeById.has(args[0])) args.length = 0;
    if (screen === "session" && !stepOf(this.session)) screen = "today";
    if (screen === "done" && !this.finishedToday) screen = "today";
    if (screen === "round" && !stepOf(this.practice)) screen = "practise";
    if (screen === "results" && !this.practice?.finished) screen = "practise";
    this.args = args;
    this.screen = screen;
    this.searching = false;
    this.changed();
  }

  /** Goes to a screen. `from` is what was tapped: the next screen grows out of it. */
  go(screen: Screen, { args = [], replace = false, from }: { args?: string[]; replace?: boolean; from?: Element | null } = {}) {
    const hash = screen === "today" ? "#/" : `#/${[screen, ...args].map((x) => encodeURIComponent(x).replaceAll("%3A", ":")).join("/")}`;
    const inAtlas = screen === "atlas" && this.screen === "atlas";
    const move = () => {
      if (replace) history.replaceState(null, "", hash);
      else if (location.hash !== hash) history.pushState(null, "", hash);
      this.follow();
      if (!inAtlas) scrollTo(0, 0);
    };
    // The atlas moves its own camera, so it doesn't need a transition as well.
    if (inAtlas) move();
    else animate(move, from, screen);
  }

  search(on: boolean) {
    this.searching = on;
    this.changed();
  }

  /** Once the atlas has been opened, the rest of it is fetched in the background so that all of it works offline. */
  keepAtlas() {
    if (this.atlasKept) return;
    this.atlasKept = true;
    void keepAtlas();
  }
  private atlasKept = false;
  /* ---------- sessions ---------- */

  /** The session in progress. One left unfinished on an earlier day is dropped: its cards are simply picked again. */
  get inProgress(): Session | null {
    const s = this.session;
    return s && !s.finished && s.day === this.today ? s : null;
  }

  get finishedToday(): Session | null {
    const s = this.session;
    return s?.finished && s.day === this.today ? s : null;
  }

  /** Whichever of the two is on screen: the day's session or a practice round. */
  get run(): Session | null {
    return this.screen === "round" || this.screen === "results" ? this.practice : this.session;
  }

  /** The question being asked. A session carries on past 4 am if the learner does. */
  get current(): Step | null {
    return stepOf(this.run);
  }

  get practiceInProgress(): Session | null {
    return stepOf(this.practice) ? this.practice : null;
  }

  /** Puts back the changed session or round, and says what to save. */
  private put(s: Session): Change {
    if (this.run === this.practice) return { practice: (this.practice = s) };
    return { session: (this.session = s) };
  }

  get card(): Card | null {
    return this.current ? (cardById.get(this.current.id) ?? null) : null;
  }

  plan(more = !!this.finishedToday) {
    return buildSession(cards, this.records, this.now(), more, () => 0, this.mode);
  }

  begin() {
    if (!this.inProgress) {
      const s = this.ready(buildSession(cards, this.records, this.now(), !!this.finishedToday, Math.random, this.mode));
      if (s.finished) return;
      this.session = s;
      this.save({ session: s });
      void navigator.storage?.persist?.().catch(() => false);
    }
    this.go("session");
  }

  /** Mixed, all flashcards or all quiz. Remembered, and it also changes what's left of a session already started. */
  setMode(mode: Mode) {
    this.mode = mode;
    const s = this.inProgress;
    if (s) this.session = this.ready(changeMode(s, mode, cards));
    this.save({ mode, ...(s && { session: this.session! }) });
    this.changed();
  }

  /** The cards the Practise screen's choices come to. */
  chosen(f = this.filter) {
    return matching(f, cards, this.records, this.flags, this.now());
  }

  setFilter(change: Partial<Filter>) {
    this.filter = { ...this.filter, ...change };
    this.changed();
  }

  practise(round: Round) {
    const s = buildRound(round, cards, this.records, this.now());
    if (s.finished) return;
    this.practice = s;
    this.save({ practice: s });
    this.go("round", { replace: this.screen === "results" });
  }

  /** Starts a round from a filter: the Practise screen's own, weak spots or flagged cards. */
  practiseFrom(f: Filter, mode: RoundMode) {
    this.filter = f;
    this.practise({ from: this.chosen(f), filter: f, mode, about: describe(f) });
  }

  /** Another round of the same kind, on the same cards. */
  again() {
    this.practiseFrom(this.filter, this.practice?.label ? "label" : this.practice?.mode === "quiz" ? "quiz" : "cards");
  }

  /** Picks the quiz questions at the moment the quiz round is reached. */
  private ready(s: Session): Session {
    const step = s.steps[s.pos];
    if (!step || step.id) return s;
    if (step.kind === "quiz") return chooseQuiz(s, cards, this.records, this.now());
    // If nothing suits a picture after all, whatever comes next has to be made ready instead.
    return step.kind === "label" ? this.ready(chooseLabels(s, cards, this.records, this.now())) : s;
  }

  private advance(s: Session): Session {
    const pos = s.pos + 1;
    return this.ready({ ...s, pos, finished: pos >= s.steps.length });
  }

  private answered(step: Partial<Step>): Session {
    const s = this.run!;
    return { ...s, steps: s.steps.map((x, i) => (i === s.pos ? { ...x, ...step } : x)) };
  }

  /** "Knew it" or "Didn't know". */
  rate(knew: boolean) {
    const step = this.current;
    if (!step || isQuiz(step) || step.kind === "label") return;
    const was = this.level(step.id);
    const rec = review(this.records.get(step.id), step.id, knew, this.now());
    this.records.set(rec.id, rec);
    this.save({ records: [rec], ...this.put(this.advance(this.answered({ right: knew, was }))) });
    this.afterMove();
  }

  pick(id: string) {
    const step = this.current;
    if (!step || !(isQuiz(step) || step.kind === "label") || step.picked) return;
    const old = this.records.get(step.id);
    const was = this.level(step.id);
    const right = step.kind === "label" ? names(step.id, id) : id === step.id;
    const rec = !right ? review(old, step.id, false, this.now()) : old ? quizRight(old, this.now()) : quizFirst(step.id, this.now());
    this.records.set(rec.id, rec);
    this.save({ records: [rec], ...this.put(this.answered({ picked: id, right, was })) });
    this.changed();
  }

  next() {
    const step = this.current;
    if (!step?.picked) return;
    this.save(this.put(this.advance(this.run!)));
    this.afterMove();
  }

  private afterMove() {
    // Going back from the finish shouldn't land on a question that has gone.
    if (this.run!.finished) this.go(this.screen === "round" ? "results" : "done", { replace: true });
    else {
      this.changed();
      scrollTo(0, 0);
    }
  }

  /* ---------- everything else ---------- */

  toggleFlag(id: string) {
    this.flags = this.flags.includes(id) ? this.flags.filter((f) => f !== id) : [...this.flags, id];
    this.save({ flags: this.flags });
    this.changed();
  }

  learnt(id: string) {
    return isLearnt(this.records.get(id), this.now());
  }

  level = (id: string): Level => levelOf(this.records.get(id), this.now());

  /** Each card's level before a finished session or round. */
  before(s: Session): (id: string) => Level {
    const was = new Map<string, Level>();
    for (const x of s.steps) if (x.was !== undefined && !was.has(x.id)) was.set(x.id, x.was);
    return (id) => was.get(id) ?? this.level(id);
  }

  exported() {
    return exportText(this.records.values(), this.flags, this.now());
  }

  /** Adds progress from a file to what's here. Returns null if the text isn't progress at all. */
  importProgress(text: string): ImportResult {
    const found = readProgress(text, this.now());
    if (!found || found === "newer") return found;
    const records = newer(this.records, found.records);
    for (const r of records) this.records.set(r.id, r);
    this.flags = [...new Set([...this.flags, ...found.flags])];
    this.save({ records, flags: this.flags });
    this.changed();
    return { brought: records.length, kept: found.records.length - records.length };
  }
}

/** "Knee", "Shoulder and hip", "Neuro", "Weak spots in cardiorespiratory". */
export function describe(f: Filter): string {
  const names = f.topics.map((t) => topicById.get(t)?.name ?? t);
  const region = PLACES.find((r) => r.topics.length === names.length && r.topics.every((t) => f.topics.includes(t)));
  const where = region ? region.name : names.length > 2 ? `${names.length} topics` : names.length ? names.join(" and ") : (decks[f.deck] ?? "");
  const what = { all: "", weak: "Weak spots", flagged: "Flagged cards" }[f.pool];
  return what && where ? `${what}: ${where}` : what || where || "Everything";
}

export const topicName = (c: Card) => topicById.get(c.topic)?.name ?? "";
