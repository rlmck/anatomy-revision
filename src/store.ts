import { type DBSchema, type IDBPDatabase, type IDBPTransaction, openDB, type StoreNames } from "idb";
import type { Rec } from "./schedule";
import type { Session } from "./session";

export interface Saved {
  records: Map<string, Rec>;
  flags: string[];
  session: Session | null;
}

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
  private constructor(private readonly db: Db | null) {}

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
      return new Store(db);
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
  }

  async load(): Promise<Saved> {
    if (!this.db) return { records: new Map(), flags: [], session: null };
    const tx = this.db.transaction(["cards", "kv"]);
    const [cards, flags, session] = await Promise.all([
      tx.objectStore("cards").getAll(),
      tx.objectStore("kv").get("flags"),
      tx.objectStore("kv").get("session"),
    ]);
    return {
      records: new Map(cards.map((r) => [r.id, r])),
      flags: (flags as string[] | undefined) ?? [],
      session: (session as Session | undefined) ?? null,
    };
  }

  /** Writes everything together or not at all, so an answer can't be saved without its place in the session. */
  async save(change: { records?: Rec[]; flags?: string[]; session?: Session }): Promise<void> {
    if (!this.db) return;
    const tx = this.db.transaction(["cards", "kv"], "readwrite");
    for (const r of change.records ?? []) void tx.objectStore("cards").put(r);
    if (change.flags) void tx.objectStore("kv").put(change.flags, "flags");
    if (change.session) void tx.objectStore("kv").put(change.session, "session");
    // Without this the browser commits only after hearing back from the page, and closing the app first loses the answer.
    tx.commit();
    await tx.done;
  }
}
