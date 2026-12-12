// قاعدة بيانات بسيطة في ملف JSON واحد (data/db.json).
import { readFileSync, writeFileSync, renameSync, existsSync, mkdirSync } from "node:fs";
import { randomUUID } from "node:crypto";

const DIR = new URL("../data/", import.meta.url);
const FILE = new URL("db.json", DIR);
const EMPTY = { emails: [], calls: [], leads: [], drafts: [], activity: [] };

if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true });
let db = existsSync(FILE) ? { ...EMPTY, ...JSON.parse(readFileSync(FILE, "utf8")) } : structuredClone(EMPTY);

function save() {
  const tmp = new URL("db.json.tmp", DIR);
  writeFileSync(tmp, JSON.stringify(db, null, 2));
  renameSync(tmp, FILE);
}

export const now = () => new Date().toISOString();
export const id = () => randomUUID();

export function all(table) {
  return db[table];
}

export function find(table, recordId) {
  return db[table].find((r) => r.id === recordId);
}

export function insert(table, record) {
  const row = { id: id(), createdAt: now(), ...record };
  db[table].unshift(row);
  save();
  return row;
}

export function update(table, recordId, changes) {
  const row = find(table, recordId);
  if (!row) return null;
  Object.assign(row, changes, { updatedAt: now() });
  save();
  return row;
}

// سجل النشاط: من فعل ماذا، يظهر في لوحة التحكم.
export function log(staff, text) {
  db.activity.unshift({ id: id(), at: now(), staff, text });
  db.activity = db.activity.slice(0, 300);
  save();
}
