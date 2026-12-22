import { type Card, cardById, cards, topicById } from "./content";
import { dayKey } from "./dates";
import { newer, parseOldApp } from "./oldApp";
import { isLearnt, quizRight, type Rec, review } from "./schedule";
import { buildSession, chooseQuiz, type Session, type Step } from "./session";
import { Store } from "./store";

export type Screen = "today" | "session" | "done" | "about";
const SCREENS: Record<string, Screen> = { "#/session": "session", "#/done": "done", "#/about": "about" };

/** The whole app state in one place. Screens read it and call its methods; it saves and tells them to redraw. */
export class App {
  records = new Map<string, Rec>();
  flags: string[] = [];
  session: Session | null = null;
  screen: Screen = "today";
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
    this.saveFailed = !this.store.saves;
    addEventListener("hashchange", () => this.follow());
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

  private save(change: Parameters<Store["save"]>[0]) {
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
    return s && Array.isArray(s.steps) && s.steps.every((x) => !x.id || cardById.has(x.id)) ? s : null;
  }

  private follow() {
    let screen = SCREENS[location.hash] ?? "today";
    if (screen === "session" && !this.current) screen = "today";
    if (screen === "done" && !this.finishedToday) screen = "today";
    this.screen = screen;
    this.changed();
  }

  go(screen: Screen, replace = false) {
    const hash = screen === "today" ? "#/" : `#/${screen}`;
    if (replace) history.replaceState(null, "", hash);
    else if (location.hash !== hash) history.pushState(null, "", hash);
    this.follow();
    scrollTo(0, 0);
  }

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

  get current(): Step | null {
    // Carries on past 4 am if the learner does.
    const s = this.session;
    return s && !s.finished ? (s.steps[s.pos] ?? null) : null;
  }

  get card(): Card | null {
    return this.current ? (cardById.get(this.current.id) ?? null) : null;
  }

  plan(more = !!this.finishedToday) {
    return buildSession(cards, this.records, this.now(), more, () => 0);
  }

  begin() {
    if (!this.inProgress) {
      const s = this.ready(buildSession(cards, this.records, this.now(), !!this.finishedToday));
      if (s.finished) return;
      this.session = s;
      this.save({ session: s });
      void navigator.storage?.persist?.().catch(() => false);
    }
    this.go("session");
  }

  /** Picks the quiz questions at the moment the quiz round is reached. */
  private ready(s: Session): Session {
    return s.steps[s.pos]?.kind === "quiz" && !s.steps[s.pos]!.id ? chooseQuiz(s, cards, this.records, this.now()) : s;
  }

  private advance(s: Session): Session {
    const pos = s.pos + 1;
    return this.ready({ ...s, pos, finished: pos >= s.steps.length });
  }

  private answered(step: Partial<Step>): Session {
    const s = this.session!;
    return { ...s, steps: s.steps.map((x, i) => (i === s.pos ? { ...x, ...step } : x)) };
  }

  /** "Knew it" or "Didn't know". */
  rate(knew: boolean) {
    const step = this.current;
    if (!step || step.kind === "quiz") return;
    const rec = review(this.records.get(step.id), step.id, knew, this.now());
    this.records.set(rec.id, rec);
    this.session = this.advance(this.answered({ right: knew }));
    this.save({ records: [rec], session: this.session });
    this.afterMove();
  }

  pick(id: string) {
    const step = this.current;
    if (!step || step.kind !== "quiz" || step.picked) return;
    const old = this.records.get(step.id);
    const right = id === step.id;
    const rec = right && old ? quizRight(old, this.now()) : right ? null : review(old, step.id, false, this.now());
    if (rec) this.records.set(rec.id, rec);
    this.session = this.answered({ picked: id, right });
    this.save({ records: rec ? [rec] : [], session: this.session });
    this.changed();
  }

  next() {
    const step = this.current;
    if (step?.kind !== "quiz" || !step.picked) return;
    this.session = this.advance(this.session!);
    this.save({ session: this.session });
    this.afterMove();
  }

  private afterMove() {
    // Going back from the finish shouldn't land on a question that has gone.
    if (this.session!.finished) this.go("done", true);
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

  /** Returns how many cards were brought in, or null if the text wasn't from the old app. */
  importOld(text: string): number | null {
    const found = parseOldApp(text, this.now());
    if (!found) return null;
    const records = newer(this.records, found.records);
    for (const r of records) this.records.set(r.id, r);
    this.flags = [...new Set([...this.flags, ...found.flags])];
    this.save({ records, flags: this.flags });
    this.changed();
    return found.records.length;
  }
}

export const topicName = (c: Card) => topicById.get(c.topic)?.name ?? "";
