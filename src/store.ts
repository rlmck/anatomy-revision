import { type DBSchema, type IDBPDatabase, type IDBPTransaction, openDB, type StoreNames } from "idb";
import type { Rec } from "./schedule";
import type { PlayedMap } from "./play";
import type { MixedMap } from "./mixups";
import type { PulseSaved } from "./pulse";
import type { Mode, Session } from "./session";

export interface Saved {
  records: Map<string, Rec>;
  flags: string[];
  session: Session | null;
  /** The last round started from the Practice screen. Kept apart so it never disturbs the day's session. */
  practice: Session | null;
  mode: Mode;
  /** When each case and game was last done, and the best so far. */
  played: PlayedMap;
  /** Which pairs have been mixed up. Null until the first release with Mix-ups has been opened. */
  mixed: MixedMap | null;
  /** Which parts of which conditions have been opened. */
  read: string[];
  /** Every go at Pulse, and the scores that were sent to this device. Null until it's first played. */
  pulse: PulseSaved | null;
}

export interface Change {
  records?: Rec[];
  /** Cards that hadn't been met before an answer that has been taken back. */
  gone?: string[];
  flags?: string[];
  session?: Session;
  practice?: Session;
  mode?: Mode;
  played?: PlayedMap;
  mixed?: MixedMap;
  read?: string[];
  pulse?: PulseSaved;
}
const KEPT = ["flags", "session", "practice", "mode", "played", "mixed", "read", "pulse"] as const;

interface Schema extends DBSchema {
  cards: { key: string; value: Rec };
  kv: { key: string; value: unknown };
}

type Db = IDBPDatabase<Schema>;
type Upgrade = (db: Db, tx: IDBPTransaction<Schema, StoreNames<Schema>[], "versionchange">) => void | Promise<void>;

/**
 * One entry per version of the saved data. Only ever add to the end: a phone that hasn't been opened for months runs
 * every step it missed. Changing an old step would leave some devices different from others.
 */
export const MIGRATIONS: Upgrade[] = [
  (db) => {
    db.createObjectStore("cards", { keyPath: "id" });
    db.createObjectStore("kv");
  },
];

export class Store {
  private constructor(
    private readonly db: Db | null,
    /** Other windows of the app on this device. Each keeps its own copy of everything, so they tell each other when it changes. */
    private others: BroadcastChannel | null = null,
  ) {}

  /** Falls back to memory if the browser won't store anything, so a session can still be done. */
  static async open(name = "anatomy-revision", migrations = MIGRATIONS): Promise<Store> {
    try {
      const db = await openDB<Schema>(name, migrations.length, {
        async upgrade(d, from, _to, tx) {
          for (const step of migrations.slice(from)) await step(d, tx);
        },
        // Another tab has a newer version of the app: let go, so it isn't left waiting.
        blocking: (_from, _to, e) => (e.target as IDBDatabase).close(),
      });
      return new Store(db, "BroadcastChannel" in globalThis ? new BroadcastChannel(name) : null);
    } catch (e) {
      console.warn("Progress can't be saved in this browser", e);
      return new Store(null);
    }
  }

  get saves() {
    return this.db !== null;
  }

  close() {
    this.db?.close();
    this.others?.close();
    this.others = null;
  }

  /** Calls `fn` whenever another window has saved something. */
  onOther(fn: () => void) {
    this.others?.addEventListener("message", fn);
  }

  async load(): Promise<Saved> {
    if (!this.db) return { records: new Map(), flags: [], session: null, practice: null, mode: "mixed", played: {}, mixed: null, read: [], pulse: null };
    const tx = this.db.transaction(["cards", "kv"]);
    const [cards, flags, session, practice, mode, played, mixed, read, pulse] = await Promise.all([tx.objectStore("cards").getAll(), ...KEPT.map((k) => tx.objectStore("kv").get(k))] as const);
    return {
      records: new Map(cards.map((r) => [r.id, r])),
      flags: (flags as string[] | undefined) ?? [],
      session: (session as Session | undefined) ?? null,
      practice: (practice as Session | undefined) ?? null,
      mode: mode === "cards" || mode === "quiz" ? mode : "mixed",
      played: (played as PlayedMap | undefined) ?? {},
      mixed: (mixed as MixedMap | undefined) ?? null,
      read: (read as string[] | undefined) ?? [],
      pulse: (pulse as PulseSaved | undefined) ?? null,
    };
  }

  /** Writes everything together or not at all, so an answer can't be saved without its place in the session. */
  async save(change: Change): Promise<void> {
    if (!this.db) return;
    const tx = this.db.transaction(["cards", "kv"], "readwrite");
    for (const r of change.records ?? []) void tx.objectStore("cards").put(r);
    for (const id of change.gone ?? []) void tx.objectStore("cards").delete(id);
    for (const k of KEPT) if (change[k]) void tx.objectStore("kv").put(change[k], k);
    // Without this the browser commits only after hearing back from the page, and closing the app first loses the answer.
    tx.commit();
    await tx.done;
    this.others?.postMessage("saved");
  }
}
