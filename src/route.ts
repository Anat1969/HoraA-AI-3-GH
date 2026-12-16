// ניתוב בכתובת: כל מצב ניתן לשיתוף בקישור.
export interface Route { view: 'map' | 'work' | 'present'; lesson?: string; part?: string }

export function parse(): Route {
  const [v, lesson, part] = location.hash.replace(/^#\/?/, '').split('/');
  if (v === 'l') return { view: 'work', lesson, part };
  if (v === 'p') return { view: 'present', lesson, part };
  return { view: 'map' };
}

export function go(r: Route) {
  const tail = [r.lesson, r.part].filter(Boolean).join('/');
  location.hash = r.view === 'map' ? '#/' : `#/${r.view === 'work' ? 'l' : 'p'}/${tail}`;
}

/** קישור צפייה לסטודנטים: אותו מסך, בלי כפתורי עריכה. */
export const readOnly = new URLSearchParams(location.search).get('view') === '1';
