// מקור הנתונים היחיד. כל תצוגה נגזרת ממנו.
// כל שינוי מוצג מיד, נשלח לענן מיד, ומה שלא הגיע נשלח שוב בפתיחה הבאה.
import { useSyncExternalStore } from 'react';

export const SUPA = 'https://ktqmwpbzcnzkhjskqisy.supabase.co';
const API = `${SUPA}/rest/v1`;
export const KEY = 'sb_publishable_IkreG7naPa1h-d4kGp1gpA_sLU4tg5q';
const CACHE = 'horaa.items.v1';
const QUEUE = 'horaa.pending.v1';
export const COURSE_ID = '00000000-0000-4000-8000-000000000001';

export type Kind = 'course' | 'lesson' | 'part';
export interface DemoLink { id: string; label: string; url: string }
export interface Tip { id: string; text: string }
export interface FileRef { id: string; name: string; path: string; type: string; size: number }
export interface ItemData { title?: string; note?: string; idea?: string; links?: DemoLink[]; tips?: Tip[]; files?: FileRef[]; haiku?: string; vision?: string; goal?: string; done?: boolean; color?: string; icon?: string; meeting?: number }
export interface Item {
  id: string;
  kind: Kind;
  parent_id: string | null;
  position: number;
  data: ItemData;
  deleted_at: string | null;
}
export type SaveState = 'idle' | 'saving' | 'saved' | 'error';
interface Pending { save?: boolean; del?: boolean; v: number }
interface State { items: Record<string, Item>; loaded: boolean; save: SaveState; savedAt: number | null }

const read = <T,>(key: string, fallback: T): T => {
  try { return JSON.parse(localStorage.getItem(key) || '') as T; } catch { return fallback; }
};

let state: State = { items: read<Record<string, Item>>(CACHE, {}), loaded: false, save: 'idle', savedAt: null };
let pending: Record<string, Pending> = read<Record<string, Pending>>(QUEUE, {});
const listeners = new Set<() => void>();
let timer: number | undefined;
let flushing = false;
let edits = 0; // כל שינוי מקומי מקדם את המונה, כדי שטעינה שיצאה לפניו לא תדרוס אותו

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}
function persist() {
  try {
    localStorage.setItem(CACHE, JSON.stringify(state.items));
    localStorage.setItem(QUEUE, JSON.stringify(pending));
  } catch { /* אחסון מלא: הענן הוא המקור */ }
}

const headers = { apikey: KEY, 'Content-Type': 'application/json' };
async function rpc(name: string, body: unknown, keepalive = false) {
  const res = await fetch(`${API}/rpc/${name}`, { method: 'POST', headers, body: JSON.stringify(body), keepalive });
  if (!res.ok) throw new Error(`${name} ${res.status}`);
}

export async function load() {
  const startedAt = edits;
  try {
    const res = await fetch(`${API}/horaa_items?select=id,kind,parent_id,position,data,deleted_at`, { headers });
    if (!res.ok) throw new Error(String(res.status));
    const rows = (await res.json()) as Item[];
    if (edits !== startedAt || flushing) { schedule(0); return; }
    const next: Record<string, Item> = {};
    for (const r of rows) next[r.id] = r;
    // מה שעוד לא הגיע לענן גובר על העותק שבענן.
    for (const id of Object.keys(pending)) if (state.items[id]) next[id] = state.items[id];
    set({ items: next, loaded: true });
    persist();
  } catch {
    set({ loaded: true, save: Object.keys(pending).length ? 'error' : state.save });
  }
  schedule(0);
}

function schedule(ms = 600) {
  window.clearTimeout(timer);
  timer = window.setTimeout(flush, ms);
}

async function flush(keepalive = false) {
  if (flushing) { schedule(300); return; }
  const ids = Object.keys(pending);
  if (!ids.length) return;
  flushing = true;
  set({ save: 'saving' });
  let failed = false;
  for (const id of ids) {
    const p = pending[id];
    const it = state.items[id];
    if (!p || !it) { delete pending[id]; continue; }
    const v = p.v;
    try {
      if (p.save) await rpc('horaa_save', { p_id: it.id, p_kind: it.kind, p_parent: it.parent_id, p_position: it.position, p_data: it.data }, keepalive);
      if (p.del) await rpc('horaa_remove', { p_id: it.id, p_deleted: !!it.deleted_at }, keepalive);
      if (pending[id] && pending[id].v === v) delete pending[id];
      edits++;
    } catch { failed = true; }
  }
  flushing = false;
  persist();
  if (failed) { set({ save: 'error' }); schedule(5000); }
  else if (Object.keys(pending).length) schedule(200);
  else set({ save: 'saved', savedAt: Date.now() });
}

/** שולח עכשיו את כל מה שממתין, ומחכה שיגיע. נדרש לפני העלאת קובץ לפריט חדש. */
export async function flushNow() {
  window.clearTimeout(timer);
  for (let i = 0; i < 20 && (flushing || Object.keys(pending).length); i++) {
    if (!flushing) await flush();
    else await new Promise((r) => setTimeout(r, 150));
  }
  return !Object.keys(pending).length;
}

function mark(id: string, what: 'save' | 'del') {
  const p = pending[id] || { v: 0 };
  // פריט חדש חייב להישמר לפני שמסמנים אותו כמחוק.
  pending[id] = { ...p, [what]: true, v: p.v + 1 };
  persist();
  schedule();
}

export const uid = () => crypto.randomUUID();

function put(item: Item, what: 'save' | 'del' = 'save') {
  edits++;
  set({ items: { ...state.items, [item.id]: item }, save: 'saving' });
  mark(item.id, what);
}

export function children(items: Record<string, Item>, kind: Kind, parent: string | null, withDeleted = false): Item[] {
  return Object.values(items)
    .filter((i) => i.kind === kind && (parent === null || i.parent_id === parent) && (withDeleted || !i.deleted_at))
    .sort((a, b) => a.position - b.position);
}

const nextPosition = (kind: Kind, parent: string | null) => {
  const list = children(state.items, kind, parent, true);
  return list.length ? list[list.length - 1].position + 1 : 1;
};

export const actions = {
  patch(id: string, data: Partial<ItemData>) {
    const it = state.items[id];
    if (it) put({ ...it, data: { ...it.data, ...data } });
  },
  patchCourse(data: Partial<ItemData>) {
    const it = state.items[COURSE_ID] || { id: COURSE_ID, kind: 'course' as const, parent_id: null, position: 0, data: {}, deleted_at: null };
    put({ ...it, data: { ...it.data, ...data } });
  },
  addLesson(): string {
    const id = uid();
    put({ id, kind: 'lesson', parent_id: null, position: nextPosition('lesson', null), data: { title: '', note: '' }, deleted_at: null });
    return id;
  },
  addPart(lessonId: string): string {
    const id = uid();
    put({ id, kind: 'part', parent_id: lessonId, position: nextPosition('part', lessonId), data: { title: '', idea: '', links: [], tips: [] }, deleted_at: null });
    return id;
  },
  remove(id: string, deleted: boolean) {
    const it = state.items[id];
    if (!it) return;
    edits++;
    set({ items: { ...state.items, [id]: { ...it, deleted_at: deleted ? new Date().toISOString() : null } }, save: 'saving' });
    mark(id, 'del');
  },
  /** מזיז פריט למקום אחר ברשימה שלו. index הוא המקום החדש בין האחים. */
  move(id: string, index: number) {
    const it = state.items[id];
    if (!it) return;
    const sibs = children(state.items, it.kind, it.kind === 'lesson' ? null : it.parent_id).filter((s) => s.id !== id);
    const at = Math.max(0, Math.min(index, sibs.length));
    const before = sibs[at - 1]?.position;
    const after = sibs[at]?.position;
    const position = before === undefined ? (after === undefined ? 1 : after - 1) : after === undefined ? before + 1 : (before + after) / 2;
    put({ ...it, position });
  },
  moveToLesson(id: string, lessonId: string) {
    const it = state.items[id];
    if (it && it.parent_id !== lessonId) put({ ...it, parent_id: lessonId, position: nextPosition('part', lessonId) });
  },
};

export function useStore(): State {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state);
}

if (typeof window !== 'undefined') {
  window.addEventListener('focus', () => { if (!Object.keys(pending).length) void load(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') void flush(true); });
  window.addEventListener('online', () => schedule(0));
}
