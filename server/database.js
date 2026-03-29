import { DB_NAME, DB_VERSION, STORES } from "../shared/constants";

class Database {
  constructor() {
    this.db = null;
  }

  async init() {
    if (this.db) return;
    return new Promise((res, rej) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        STORES.forEach((s) => {
          if (!db.objectStoreNames.contains(s)) {
            db.createObjectStore(s, { keyPath: "id" });
          }
        });
      };
      req.onsuccess = (e) => {
        this.db = e.target.result;
        res();
      };
      req.onerror = () => rej(req.error);
    });
  }

  async _tx(store, mode, fn) {
    await this.init();
    return new Promise((res, rej) => {
      const tx = this.db.transaction(store, mode);
      const st = tx.objectStore(store);
      const req = fn(st);
      if (req) {
        req.onsuccess = () => res(req.result);
        req.onerror = () => rej(req.error);
      } else {
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
      }
    });
  }

  async get(store, id) {
    return this._tx(store, "readonly", (s) => s.get(id));
  }

  async getAll(store) {
    await this.init();
    return new Promise((res, rej) => {
      const tx = this.db.transaction(store, "readonly");
      const req = tx.objectStore(store).getAll();
      req.onsuccess = () => res(req.result);
      req.onerror = () => rej(req.error);
    });
  }

  async put(store, data) {
    return this._tx(store, "readwrite", (s) => s.put(data));
  }

  async delete(store, id) {
    return this._tx(store, "readwrite", (s) => s.delete(id));
  }

  async find(store, predicate) {
    const all = await this.getAll(store);
    return all.filter(predicate);
  }

  async findOne(store, predicate) {
    const all = await this.getAll(store);
    return all.find(predicate);
  }
}

export const db = new Database();
