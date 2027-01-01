import { flushSync } from "preact/compat";
import { placeById, PLACES } from "./atlas/anatomy";
import { type Card, cardById, cards, decks, topicById } from "./content";
import { conditionById, type Tab } from "./conditions";
import { causeById } from "./pain";
import { groupOf } from "./glossary";
import { jointById } from "./jointPages";
import { DAY, dayKey, HOUR } from "./dates";
import { buildRound, EVERYTHING, type Filter, inScope, matching, type Round, type RoundMode } from "./practice";
import { names, targetOf } from "./label";
import { choosePairs, MIX, type MixedMap, mixedUp, mixSteps, mixWorks } from "./mixups";
import { type Level, levelOf } from "./progress";
import { partKey, type Whole, wholeApp } from "./whole";
import { type Case, casesFor, dealViva, type GameName, type GameSet, GAMES, gameKey, nextCase, nextGame, type PlayedMap, setFits, setOf, vivasFor } from "./play";
import { isLearnt, quizFirst, quizRight, type Rec, review, slip } from "./schedule";
import { buildSession, changeMode, chooseLabels, chooseQuiz, isQuiz, labelSlots, type Mark, type Mode, type Score, type Session, type Step } from "./session";
import type { Change, Store } from "./store";
import { keepAtlas } from "./offline";
import { change as animate } from "./motion";
import { type Beat, deal, decode, type Go, isDay, isOver, newPulse, nextAt, type PulseSaved, READY, sumOf } from "./pulse";
import { box, scrollTop } from "./shell";
import { exportText, newer, readProgress } from "./transfer";

/** "session" and "done" are the day's session. "round" and "results" are the same two screens for practice. */
const SCREENS = ["today", "session", "done", "practice", "round", "results", "progress", "about", "atlas", "guides", "guide", "cases", "conditions", "condition", "joint", "games", "viva", "pulse", "diagnose", "glossary"] as const;
export type Screen = (typeof SCREENS)[number];

export type ImportResult = { brought: number; kept: number; flagged: number } | "newer" | null;

/** Everything an answer changed, as it was before it. */
interface Undo {
  /** Which of the two runs it was in. */
  of: "session" | "practice";
  run: Session;
  /** The cards it counted towards. Undefined for one that hadn't been met. */
  records: [id: string, rec: Rec | undefined][];
  played: PlayedMap;
  mixed: MixedMap;
}

/** "Another 10 minutes" doesn't bring back a case done within this long. */
const STALE = 6 * DAY;

/** A session left on a question this long, into another day, is over. */
const AWAY = 3 * HOUR;

const stepOf = (s: Session | null): Step | null => (s && !s.finished ? (s.steps[s.pos] ?? null) : null);

/** Practice on every subject at once, in an address. */
export const ALL = "all";

/** Part of an address in plain letters. One that's been cut short or mistyped is left as it is. */
const decoded = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

/** The whole app state in one place. Screens read it and call its methods; it saves and tells them to redraw. */
export class App {
  records = new Map<string, Rec>();
  flags: string[] = [];
  session: Session | null = null;
  practice: Session | null = null;
  mode: Mode = "mixed";
  /** When each case and game was last done, and the best so far. */
  played: PlayedMap = {};
  /** Which pairs of cards have been taken for each other, and how often. */
  mixed: MixedMap = {};
  /** Which parts of which conditions have been opened. */
  read: string[] = [];
  /** Every go at Pulse, and the scores sent by somebody else. */
  pulse: PulseSaved = newPulse();
  /** Kept while the app is open, so coming back from a round finds the same choices. */
  filter: Filter = EVERYTHING;
  screen: Screen = "today";
  /** What comes after the screen in the address, such as the topic of a guide. */
  args: string[] = [];
  searching = false;
  saveFailed = false;
  /** Goes up when an answer is taken back or a round begins, so the question is drawn afresh even if it's the same one. */
  drawn = 0;
  /** True until the question that came back is answered. */
  private returned: Session | null = null;
  get cameBack() {
    return !!this.returned && this.returned === this.run;
  }
  private undo: Undo | null = null;
  private listeners = new Set<() => void>();

  constructor(
    readonly store: Store,
    private readonly now: () => number = Date.now,
  ) {}

  async start() {
    this.take(await this.store.load());
    this.filter = this.practice?.filter ?? EVERYTHING;
    this.saveFailed = !this.store.saves;
    this.store.onOther(() => void this.catchUp());
    addEventListener("hashchange", () => {
      if (this.screen === "atlas" && location.hash.startsWith("#/atlas")) return this.follow();
      animate(() => this.follow(), null, "back", () => scrollTop((history.state as { y?: number } | null)?.y));
    });
    // Left open overnight, the page would otherwise still show yesterday.
    let left = this.now();
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "visible") left = this.now();
      else if (this.screen === "session" && !this.inProgress && this.now() - left > AWAY) this.go("today", { replace: true });
      else this.changed();
    });
    this.follow();
  }

  private take(saved: Awaited<ReturnType<Store["load"]>>) {
    this.records = saved.records;
    this.flags = saved.flags;
    this.session = this.usable(saved.session);
    this.practice = this.usable(saved.practice);
    this.mode = saved.mode;
    this.played = saved.played;
    this.mixed = saved.mixed ?? this.alreadyMixed();
    this.read = saved.read;
    this.pulse = saved.pulse ?? this.pulse;
  }

  /** Another window has saved something. Without reading it in, the next answer here would write over it. */
  private async catchUp() {
    try {
      // Anything answered here while that was being read has been saved since, so it's read again.
      for (let saves = -1; saves !== this.saves; ) {
        saves = this.saves;
        const saved = await this.store.load();
        if (saves === this.saves) this.take(saved);
      }
    } catch (e) {
      return console.warn("Couldn't read what another window saved", e);
    }
    this.undo = null;
    // Its question may have been answered over there.
    if (["session", "done", "round", "results"].includes(this.screen)) this.follow();
    else this.changed();
  }
  /** How many times this window has saved. */
  private saves = 0;

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  }

  private changed() {
    // A finish screen belongs to its day.
    if (this.screen === "done" && !this.finishedToday) {
      this.screen = "today";
      history.replaceState(null, "", "#/");
    }
    for (const fn of this.listeners) fn();
  }

  private save(change: Change) {
    this.saves++;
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

  /** A saved session is only good if every card, case and game in it is still in the app. */
  private usable(s: Session | null): Session | null {
    if (!s || !Array.isArray(s.steps) || !s.steps.every((x) => (!x.id || cardById.has(x.id)) && (!x.scene || !!targetOf(x.id, x.scene)) && (!x.set || !!setOf(x.set)) && (!x.pair || mixWorks(x)))) return null;
    // A case half done may have been given more steps since, or fewer.
    const now = stepOf(s);
    if (now?.kind !== "case" || !now.set) return s;
    const [at, all] = [now.at ?? 0, setOf<Case>(now.set)!.steps.length];
    return (now.picked ? at === all : at < all) ? s : null;
  }

  /** On the first visit with Mix-ups, the last session and round say what's been mixed up so far. */
  private alreadyMixed(): MixedMap {
    const wrong = [this.session, this.practice].flatMap((s) => s?.steps ?? []).filter((x) => x.right === false && x.picked && cardById.has(x.picked) && x.picked !== x.id);
    return wrong.reduce((m, x) => mixedUp(m, x.id, x.picked!, this.now()), {} as MixedMap);
  }

  private follow() {
    const [name, ...args] = location.hash.replace(/^#\/?/, "").split("/").map(decoded);
    // Practice used to be spelled "practise" in links, and saved ones must still open it.
    let screen = SCREENS.find((s) => s === (name === "practise" ? "practice" : name)) ?? "today";
    if (screen === "guide" && !topicById.has(args[0] ?? "")) screen = "guides";
    if (screen === "condition" && !conditionById.has(args[0] ?? "")) screen = "conditions";
    if (screen === "joint" && !jointById.has(args[0] ?? "")) screen = "guides";
    if (screen === "glossary" && !groupOf(args[0] ?? "")) args.length = 0;
    if (screen === "diagnose" && !causeById.has(args[0] ?? "")) args.length = 0;
    if (screen === "practice") {
      // One page for each subject, and one for everything. A subject opened afresh starts with all of its cards.
      args.length = args[0] === ALL || decks[args[0] ?? ""] ? 1 : 0;
      const deck = args[0] === ALL ? "" : args[0];
      if (deck !== undefined && deck !== this.filter.deck) this.filter = { ...EVERYTHING, deck };
    }
    if (screen === "atlas" && args[0] && !placeById.has(args[0])) args.length = 0;
    if (screen === "session" && !stepOf(this.session)) screen = "today";
    if (screen === "done" && !this.finishedToday) screen = "today";
    if (screen === "round" && !stepOf(this.practice)) screen = "practice";
    if (screen === "results" && !this.practice?.finished) screen = "practice";
    if (screen === "pulse" && args.length) {
      // The address of somebody's score. It's taken in, and the address goes back to that of the game.
      this.receive(args[0]!, args[1] ?? "");
      args.length = 0;
      history.replaceState(null, "", "#/pulse");
    } else if (screen !== "pulse") this.sent = null;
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
      else if (location.hash !== hash) {
        // Kept so that going back finds the same place in a long list.
        history.replaceState({ y: box.scrollTop }, "");
        history.pushState(null, "", hash);
      }
      this.follow();
      if (!inAtlas) scrollTop();
    };
    // The atlas moves its own camera, so it doesn't need a transition as well.
    if (inAtlas) move();
    else animate(move, from, screen);
  }

  search(on: boolean) {
    this.searching = on;
    // Drawn at once, or the first letters of a quick typist would be taken for the page's own shortcuts.
    flushSync(() => this.changed());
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

  /** A round that can be carried on with. A game can't: it would only start again. */
  get practiceInProgress(): Session | null {
    const step = stepOf(this.practice);
    return step && step.kind !== "game" && !(step.kind === "case" && step.picked) ? this.practice : null;
  }

  /** Puts back the changed session or round, and says what to save. */
  private put(s: Session, run = this.run): Change {
    if (run === this.practice) return { practice: (this.practice = s) };
    return { session: (this.session = s) };
  }

  /** Notes how things stand before an answer, so that it can be taken back. */
  private note(...ids: string[]) {
    const run = this.run!;
    this.undo = { of: run === this.practice ? "practice" : "session", run, records: [...new Set(ids)].map((id) => [id, this.records.get(id)]), played: this.played, mixed: this.mixed };
  }

  /** Whether the last answer on this screen can still be taken back. Not in a game, where a slip hardly counts, nor once a session or round is over. */
  get canUndo() {
    const now = this.run;
    return !!this.undo && !!now && ["session", "round"].includes(this.screen) && this.undo.of === (now === this.practice ? "practice" : "session");
  }

  /** Takes back the last answer: the card goes back to exactly what was saved before it, and its question returns. */
  takeBack() {
    if (!this.canUndo) return;
    const { of, run, records, played, mixed } = this.undo!;
    const back = records.flatMap(([, r]) => r ?? []);
    const gone = records.filter(([, r]) => !r).map(([id]) => id);
    for (const r of back) this.records.set(r.id, r);
    for (const id of gone) this.records.delete(id);
    this.played = played;
    this.mixed = mixed;
    this[of] = run;
    this.undo = null;
    this.drawn++;
    this.returned = run;
    this.save({ records: back, gone, played, mixed, [of]: run });
    this.changed();
    scrollTop();
  }

  get card(): Card | null {
    return this.current ? (cardById.get(this.current.id) ?? null) : null;
  }

  plan(more = !!this.finishedToday) {
    return this.fresh(buildSession(cards, this.records, this.now(), more, () => 0, this.mode), () => 0);
  }

  /** Extra time ends with a few mix-ups if every case has been done lately. */
  private fresh(s: Session, random: () => number = Math.random): Session {
    const last = this.played[nextCase(this.records, this.played)]?.last ?? 0;
    if (!s.more || this.now() - last > STALE) return s;
    const steps = s.steps.flatMap((x) => (x.kind === "case" ? mixSteps(choosePairs(this.records, this.mixed, this.now(), random, 3), random) : [x]));
    return { ...s, steps };
  }

  begin() {
    if (!this.inProgress) {
      const s = this.ready(this.fresh(buildSession(cards, this.records, this.now(), !!this.finishedToday, Math.random, this.mode)));
      if (s.finished) return;
      this.session = s;
      this.undo = null;
      this.save({ session: s });
      void navigator.storage?.persist?.().catch(() => false);
    }
    this.go("session");
  }

  /** Mixed, all flashcards or all quiz. Remembered, and it also changes what's left of a session already started. */
  setMode(mode: Mode) {
    this.mode = mode;
    const s = this.inProgress;
    this.undo = null;
    if (s) this.session = this.ready(changeMode(s, mode, cards, Math.random, labelSlots(cards.filter((c) => this.records.has(c.id)))));
    this.save({ mode, ...(s && { session: this.session! }) });
    this.changed();
  }

  /** The cards the Practice screen's choices come to. */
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
    this.undo = null;
    this.practice = s;
    this.save({ practice: s });
    this.go("round", { replace: this.screen === "results" });
  }

  /** Starts a round from a filter: the Practice screen's own, weak spots or flagged cards. */
  practiseFrom(f: Filter, mode: RoundMode) {
    this.filter = f;
    this.practise({ from: this.chosen(f), filter: f, mode, about: describe(f) });
  }

  /** Another round of the same kind, on the same cards. */
  again() {
    if (this.practice?.viva) return this.playViva();
    if (this.practice?.mix) return this.playMix();
    this.practiseFrom(this.filter, this.practice?.label ? "label" : this.practice?.mode === "quiz" ? "quiz" : "cards");
  }

  /** Picks the quiz questions at the moment the quiz round is reached. */
  private ready(s: Session): Session {
    const step = s.steps[s.pos];
    if (!step || step.id || step.set) return s;
    if (step.kind === "game" || step.kind === "case") return { ...s, steps: s.steps.map((x) => (x === step ? { ...x, ...(x.kind === "case" ? { set: nextCase(this.records, this.played) } : nextGame(this.records, this.played, Math.random)) } : x)) };
    if (step.kind === "quiz") return chooseQuiz(s, cards, this.records, this.now());
    // If nothing suits a picture after all, whatever comes next has to be made ready instead.
    return step.kind === "label" ? this.ready(chooseLabels(s, cards, this.records, this.now())) : s;
  }

  private advance(s: Session): Session {
    const pos = s.pos + 1;
    return this.ready({ ...s, pos, finished: pos >= s.steps.length });
  }

  private answered(step: Partial<Step>, s = this.run!): Session {
    return { ...s, steps: s.steps.map((x, i) => (i === s.pos ? { ...x, ...step } : x)) };
  }

  /** "Knew it" or "Didn't know". */
  rate(knew: boolean) {
    const step = this.current;
    if (!step || (step.kind !== "review" && step.kind !== "new") || isQuiz(step)) return;
    const was = this.level(step.id);
    this.note(step.id);
    const rec = review(this.records.get(step.id), step.id, knew, this.now());
    this.records.set(rec.id, rec);
    this.save({ records: [rec], ...this.put(this.advance(this.answered({ right: knew, was }))) });
    this.afterMove();
  }

  /** `shown` is for an answer a hint had just given away. Getting it right then doesn't put off when the card comes back. */
  pick(id: string, shown = false) {
    const step = this.current;
    if (!step || !(isQuiz(step) || step.kind === "label") || step.picked) return;
    this.note(step.id);
    const old = this.records.get(step.id);
    const was = this.level(step.id);
    const right = step.kind === "label" ? names(step.id, id) : id === step.id;
    const rec = !right ? review(old, step.id, false, this.now()) : !old ? quizFirst(step.id, this.now()) : shown ? old : quizRight(old, this.now());
    this.records.set(rec.id, rec);
    this.save({ records: [rec], ...(!right && this.confused([[step.id, id]])), ...this.put(this.answered({ picked: id, right, was })) });
    this.changed();
  }

  /* ---------- mix-ups ---------- */

  /** Remembers which cards were taken for each other, so that Mix-ups can start with them. */
  private confused(pairs: readonly (readonly [string, string])[]): Change {
    const before = this.mixed;
    for (const [a, b] of pairs) if (cardById.has(a) && cardById.has(b) && a !== b) this.mixed = mixedUp(this.mixed, a, b, this.now());
    return this.mixed === before ? {} : { mixed: this.mixed };
  }

  playMix() {
    const steps = mixSteps(choosePairs(this.records, this.mixed, this.now(), Math.random, MIX, (c) => inScope(this.filter, c)), Math.random);
    if (!steps.length) return;
    this.undo = null;
    this.practice = { day: this.today, more: false, mode: "mixed", mix: true, about: "Mix-ups", filter: this.filter, steps, pos: 0, finished: false };
    this.save({ practice: this.practice });
    this.go("round", { replace: this.screen === "results" });
  }

  /** Which of the two it was. Straight after seeing them a right answer proves little, so only the later one counts for the card. */
  choose(id: string) {
    const step = this.current;
    if (step?.kind !== "mix" || step.picked) return;
    this.note(step.id);
    const right = id === step.id;
    const was = this.level(step.id);
    const records = right && step.teach ? [] : this.marked([{ id: step.id, right }], slip);
    if (!right) this.confused([[step.id, id]]);
    const pair = this.mixed[step.pair!];
    // Told apart later on, it counts for less from now on.
    this.mixed = { ...this.mixed, [step.pair!]: { last: 0, ...pair, n: right && !step.teach ? Math.floor((pair?.n ?? 0) / 2) : (pair?.n ?? 0), seen: this.now() } };
    this.save({ records, mixed: this.mixed, ...this.put(this.answered({ picked: id, right, was })) });
    this.changed();
  }

  /* ---------- cases, games and spoken questions ---------- */

  /**
   * What a game or a case says about the cards in it. Only those already met: the others still get a proper
   * introduction as new cards.
   */
  private marked(marks: readonly Mark[], how: typeof review | typeof slip): Rec[] {
    // Several goes at one card in one game are one answer, and a miss among them counts.
    const cards = [...new Set(marks.map((m) => m.id))].map((id) => ({ id, right: marks.every((m) => m.id !== id || m.right) }));
    const recs = cards.flatMap(({ id, right }) => {
      const old = this.records.get(id);
      return old ? [right ? quizRight(old, this.now()) : how === slip ? slip(old, this.now()) : review(old, id, false, this.now())] : [];
    });
    for (const r of recs) this.records.set(r.id, r);
    return recs;
  }

  private done(key: string, best?: number): Change {
    const was = this.played[key];
    this.played = { ...this.played, [key]: { times: (was?.times ?? 0) + 1, last: this.now(), ...(best !== undefined && { best }) } };
    return { played: this.played };
  }

  /**
   * The end of a game. Says whether it was the best yet. A game ends a moment after its last move, and the learner may
   * have left by then, so the result goes to the run the game was in and not to whatever is showing.
   */
  finishGame(step: Step, score: Omit<Score, "best">, marks: Mark[], mixed: [string, string][] = []) {
    const runs = [this.run, this.practice, this.session];
    const run = runs.find((r) => stepOf(r) === step) ?? runs.find((r) => stepOf(r)?.game === step.game && stepOf(r)?.set === step.set);
    if (!run || stepOf(run)!.kind !== "game" || stepOf(run)!.picked) return;
    this.undo = null;
    const key = gameKey(step.game!, step.set!);
    const was = this.played[key]?.best;
    // Without the clock there's no time to beat, and a Blitz is as long as it takes.
    const now = step.game === "match" ? score.seconds : score.calm ? undefined : score.right;
    const better = now !== undefined && (was === undefined || (step.game === "match" ? now < was : now > was));
    const records = this.marked(marks, slip);
    // The first go is a mark to beat, not a record.
    const put = this.put(this.answered({ picked: "done", marks, score: { ...score, ...(better && was !== undefined && { best: true }) } }, run), run);
    this.save({ records, ...this.confused(mixed), ...this.done(key, better ? now : was), ...put });
    this.changed();
  }

  /** An answer to one step of a case. */
  answerCase(pick: string, right: boolean) {
    const step = this.current;
    const at = step?.at ?? 0;
    if (step?.kind !== "case" || step.picked || step.picks?.[at] !== undefined) return;
    const mark = { id: setOf<Case>(step.set)!.steps[at]!.card, right };
    this.note(mark.id);
    const records = this.marked([mark], review);
    this.save({ records, ...this.put(this.answered({ at, picks: [...(step.picks ?? []), pick], marks: [...(step.marks ?? []), mark] })) });
    this.changed();
  }

  /** On to the next step of a case, then to its summary, then out of it. */
  nextInCase() {
    const step = this.current;
    if (step?.kind !== "case") return;
    const all = setOf<Case>(step.set)!.steps.length;
    const at = (step.at ?? 0) + 1;
    if (step.picked || at > all) return this.next();
    if ((step.picks?.length ?? 0) < at) return;
    const over = at === all;
    this.save({ ...this.put(this.answered({ at, ...(over && { picked: "done" }) })), ...(over && this.done(step.set!)) });
    this.changed();
    scrollTop();
  }

  /** How a spoken answer went, as marked by the person asking. Saying it aloud is recalling it, so it counts in full. */
  heard(right: boolean) {
    const step = this.current;
    if (step?.kind !== "viva") return;
    const was = this.level(step.id);
    this.note(step.id);
    const rec = review(this.records.get(step.id), step.id, right, this.now());
    this.records.set(rec.id, rec);
    this.save({ records: [rec], ...this.put(this.advance(this.answered({ right, was }))) });
    this.afterMove();
  }

  /** The page of Practice for the subject chosen, or the one for everything. */
  toPractice(replace = false) {
    this.go("practice", { args: [this.filter.deck || ALL], replace });
  }
  /** Leaving a round leads back to where rounds of its kind are chosen. */
  leave(replace = false, kind = this.current?.kind) {
    const home = kind === "game" ? "games" : kind === "case" ? "cases" : kind === "viva" ? "viva" : null;
    if (home) this.go(home, { replace });
    else this.toPractice(replace);
  }

  private practiseStep(step: Partial<Step>, about: string) {
    this.undo = null;
    this.drawn++;
    this.practice = { day: this.today, more: false, mode: "mixed", about, filter: this.filter, steps: [{ kind: "case", id: "", side: "term", ...step }], pos: 0, finished: false };
    this.save({ practice: this.practice });
    this.go("round", { replace: this.screen === "round" });
  }
  /** Another case comes from the subject chosen on Practice, if it has any. */
  playCase(set = this.caseNext(this.current?.set)) {
    this.practiseStep({ kind: "case", set }, setOf<Case>(set)!.title);
  }
  caseNext(not?: string) {
    const some = casesFor(this.filter);
    return nextCase(this.records, this.played, not, some.length ? some : undefined);
  }
  playGame(game: GameName, set = this.gameNext(game)) {
    this.practiseStep({ kind: "game", game, set }, `${GAMES[game].name}: ${setOf<GameSet>(set)!.name}`);
  }
  private gameNext(game: GameName) {
    const some = GAMES[game].sets.some((s) => setFits(this.filter, s));
    return nextGame(this.records, this.played, Math.random, game, this.screen === "round" ? this.current?.set : undefined, some ? (s) => setFits(this.filter, s) : undefined).set;
  }
  /** Spoken questions, on what's chosen on Practice, asked by someone else or answered alone. */
  playViva(solo = !!this.practice?.solo) {
    const list = vivasFor(this.filter);
    const steps = dealViva(list, this.records, this.today, Math.random).map((v): Step => ({ kind: "viva", id: v.card, set: v.id, side: "term" }));
    this.practice = { day: this.today, more: false, mode: "mixed", viva: true, solo, about: `Quiz me: ${describe({ ...this.filter, pool: "all" })}`, filter: this.filter, steps, pos: 0, finished: !steps.length };
    if (!steps.length) return;
    this.undo = null;
    this.save({ practice: this.practice });
    this.go("round", { replace: this.screen === "results" });
  }

  next() {
    const step = this.current;
    if (!step?.picked) return;
    // A game or a case on its own already ended with what was missed, so it goes back to where it was chosen.
    if (this.screen === "round" && (step.kind === "game" || step.kind === "case")) {
      this.save(this.put(this.advance(this.run!)));
      return this.leave(true, step.kind);
    }
    this.save(this.put(this.advance(this.run!)));
    this.afterMove();
  }

  /** From the end of a case to the page about it. Going back from there leads to the list of cases. */
  readAbout(id: string) {
    this.save(this.put(this.advance(this.run!)));
    history.replaceState(null, "", "#/cases");
    scrollTop();
    this.go("condition", { args: [id] });
  }

  private afterMove() {
    // Going back from the finish shouldn't land on a question that has gone.
    if (this.run!.finished) this.go(this.screen === "round" ? "results" : "done", { replace: true });
    else {
      this.changed();
      scrollTop();
    }
  }

  /* ---------- the daily game ---------- */

  /** The day whose score has just arrived from somebody, or "broken" if the link couldn't be read. */
  sent: string | null = null;
  private receive(day: string, code: string) {
    const them = isDay(day) && day <= this.today ? decode(code) : null;
    this.sent = !them ? "broken" : them.tag === this.pulse.tag ? null : day;
    if (!this.sent || !them) return;
    this.pulse = { ...this.pulse, theirs: { ...this.pulse.theirs, [day]: code } };
    this.save({ pulse: this.pulse });
  }

  /** The go in progress or finished today. One started just before 4 am carries on past it. */
  get pulseDay(): string {
    const late = Object.keys(this.pulse.days).find((d) => !this.pulse.days[d]!.over && !isOver(this.pulse.days[d]!, this.now()));
    return late ?? this.today;
  }

  private putPulse(day: string, go: Go): Change {
    this.pulse = { ...this.pulse, days: { ...this.pulse.days, [day]: go } };
    return { pulse: this.pulse };
  }

  /** One go a day. It's saved before the first picture shows, and the minute runs whether or not anyone's looking. */
  startPulse() {
    const day = this.today;
    if (this.pulse.days[day]) return;
    this.sent = null;
    this.save(this.putPulse(day, { at: this.now() + READY, sum: sumOf(deal(day)), hits: [] }));
    this.changed();
  }

  answerPulse(day: string, beat: Beat, pick: string) {
    const go = this.pulse.days[day];
    const now = this.now();
    if (!go || go.over || isOver(go, now) || now < nextAt(go)) return;
    this.save(this.putPulse(day, { ...go, hits: [...go.hits, { t: Math.floor((now - go.at) / 100), right: pick === beat.id, pick, ms: now - go.at }] }));
    this.changed();
  }

  /** Counts a finished go towards its cards, as any other game does. One that was walked away from is counted when it's next seen. */
  endPulse() {
    for (const [day, go] of Object.entries(this.pulse.days)) {
      if (go.over || !isOver(go, this.now())) continue;
      const asked = deal(day);
      this.undo = null;
      const said = go.hits.map((h, i) => ({ ...h, id: asked[i]!.id }));
      const records = this.marked(said, slip);
      this.save({ records, ...this.confused(said.filter((h) => !h.right).map((h) => [h.id, h.pick] as const)), ...this.putPulse(day, { ...go, over: true }) });
      this.changed();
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

  /** How much of everything in the app has been done. */
  get whole(): Whole {
    return wholeApp(this.level, this.played, this.mixed, this.read);
  }

  /** Notes that a part of a condition's page has been opened, or a joint's read to the end. Nothing on screen depends on it, so nothing is redrawn. */
  opened(page: string, part: Tab | "end") {
    const key = partKey(page, part);
    if (this.read.includes(key)) return;
    this.read = [...this.read, key];
    this.save({ read: this.read });
  }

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
    this.undo = null;
    const flags = [...new Set([...this.flags, ...found.flags])];
    // Cards this version doesn't have are kept, in case a later one does, but there's nothing to show for them.
    const here = (list: readonly { id: string }[]) => list.filter((r) => cardById.has(r.id)).length;
    const flagged = here(flags.map((id) => ({ id }))) - here(this.flags.map((id) => ({ id })));
    this.flags = flags;
    this.save({ records, flags });
    this.changed();
    return { brought: here(records), kept: here(found.records) - here(records), flagged };
  }
}

/** "Knee", "Shoulder and hip", "Neuro", "Weak spots in cardiorespiratory". */
export function describe(f: Filter): string {
  const names = f.topics.map((t) => topicById.get(t)?.name ?? t);
  // One topic goes by its own name, which says more than the part of the body it's in.
  const region = names.length > 1 && PLACES.find((r) => r.topics.length === names.length && r.topics.every((t) => f.topics.includes(t)));
  const where = region ? region.name : names.length > 2 ? `${names.length} topics` : names.length ? names.join(" and ") : (decks[f.deck] ?? "");
  const what = { all: "", new: "New cards", weak: "Weak spots", flagged: "Flagged cards" }[f.pool];
  return what && where ? `${what}: ${where}` : what || where || "Everything";
}

export const topicName = (c: Card) => topicById.get(c.topic)?.name ?? "";
