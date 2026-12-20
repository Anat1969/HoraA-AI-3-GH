// ניתוב בכתובת: כל מצב ניתן לשיתוף בקישור.
export interface Route { view: 'cover' | 'open' | 'syllabus' | 'map' | 'work' | 'present'; lesson?: string; part?: string }

export function parse(): Route {
  const [v, lesson, part] = location.hash.replace(/^#\/?/, '').split('/');
  if (v === 'l') return { view: 'work', lesson, part };
  if (v === 'p') return { view: 'present', lesson, part };
  if (v === 'open') return { view: 'open' };
  if (v === 'syllabus') return { view: 'syllabus' };
  if (v === 'map') return { view: 'map' };
  return { view: 'cover' };
}

const listeners = new Set<() => void>();
/** מעבר בלחיצה מתעדכן מיד, בלי לחכות לאירוע של הדפדפן, כדי שהקלדה לא תיפול על המסך הקודם. */
export function onRoute(l: () => void) {
  listeners.add(l);
  window.addEventListener('hashchange', l);
  return () => { listeners.delete(l); window.removeEventListener('hashchange', l); };
}

export function go(r: Route) {
  const tail = [r.lesson, r.part].filter(Boolean).join('/');
  location.hash = r.view === 'cover' ? '#/' : r.view === 'open' || r.view === 'map' || r.view === 'syllabus' ? `#/${r.view}` : `#/${r.view === 'work' ? 'l' : 'p'}/${tail}`;
  listeners.forEach((l) => l());
}

/** קישור צפייה לסטודנטים: אותו מסך, בלי כפתורי עריכה. */
export const readOnly = new URLSearchParams(location.search).get('view') === '1';
