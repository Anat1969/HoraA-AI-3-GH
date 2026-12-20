import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { actions, children, COURSE_ID, load, useStore, type Item } from './store';
import { Icon, TOOLS } from './ui';
import { go, onRoute, parse, readOnly, type Route } from './route';
import { CourseMap } from './views/CourseMap';
import { Workspace } from './views/Workspace';
import { Present } from './views/Present';
import { Trash } from './views/Trash';
import { Cover } from './views/Cover';
import { Open } from './views/Open';
import { Syllabus } from './views/Syllabus';

declare const __COMMIT__: string;
const SESSION = 'https://claude.ai/code/session_018qeN199oZVyz4X47zbUsny';

interface MenuItem { label: string; hint?: string; onSelect: () => unknown }
interface MenuElement extends HTMLElement { items: MenuItem[]; status: string }

const hhmm = (t: number) => new Date(t).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });

export interface Undo { id: string; text: string }

export default function App() {
  const st = useStore();
  const [route, setRoute] = useState<Route>(parse);
  const [trash, setTrash] = useState(false);
  const [undo, setUndo] = useState<Undo | null>(null);
  const [copied, setCopied] = useState(false);
  const menu = useRef<MenuElement>(null);

  useEffect(() => {
    void load();
    return onRoute(() => setRoute(parse()));
  }, []);

  const lessons = useMemo(() => children(st.items, 'lesson', null), [st.items]);
  const course = st.items[COURSE_ID];
  const title = course?.data.title ?? 'AI לאדריכלים';
  const lesson = lessons.find((l) => l.id === route.lesson) || lessons[0];
  const parts = useMemo(() => (lesson ? children(st.items, 'part', lesson.id) : []), [st.items, lesson]);
  const part = parts.find((p) => p.id === route.part) || parts[0];
  const deleted = useMemo(() => Object.values(st.items).filter((i) => i.deleted_at), [st.items]);

  useEffect(() => { document.title = `${title || 'AI לאדריכלים'}: מערך השיעור`; }, [title]);

  const remove = useCallback((it: Item) => {
    actions.remove(it.id, true);
    setUndo({ id: it.id, text: it.kind === 'lesson' ? 'הנושא עבר לסל המחזור' : 'החלק עבר לסל המחזור' });
  }, []);
  useEffect(() => {
    if (!undo) return;
    const t = window.setTimeout(() => setUndo(null), 7000);
    return () => window.clearTimeout(t);
  }, [undo]);

  const addLesson = useCallback(() => go({ view: 'work', lesson: actions.addLesson() }), []);
  const addPart = useCallback((lessonId: string) => go({ view: 'work', lesson: lessonId, part: actions.addPart(lessonId) }), []);

  const lessonId = lesson?.id;
  useEffect(() => {
    const el = menu.current;
    if (!el) return;
    el.items = readOnly ? [] : [
      { label: 'נושא חדש', onSelect: addLesson },
      ...(lessonId ? [{ label: 'חלק חדש בנושא', onSelect: () => addPart(lessonId) }] : []),
      {
        label: copied ? 'הקישור הועתק' : 'קישור צפייה לסטודנטים',
        hint: 'בלי כפתורי עריכה',
        onSelect: () => {
          const u = new URL(location.href);
          u.searchParams.set('view', '1');
          void navigator.clipboard?.writeText(u.href).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 2500); });
        },
      },
      { label: `סל המחזור (${deleted.length})`, hint: 'שחזור של מה שנמחק', onSelect: () => setTrash(true) },
    ];
    el.status = readOnly ? 'מצב צפייה'
      : st.save === 'saved' && st.savedAt ? `נשמר ${hhmm(st.savedAt)}`
      : st.save === 'saving' ? 'שומר...'
      : st.save === 'error' ? 'לא נשמר בענן, מנסה שוב' : '';
  }, [st.save, st.savedAt, deleted.length, lessonId, addLesson, addPart, copied]);

  if (route.view === 'present' && lesson) {
    return <Present lesson={lesson} lessonIndex={lessons.indexOf(lesson)} parts={parts} part={part} tools={route.part === TOOLS.key} />;
  }

  const tab = (view: Route['view'], icon: string, text: string, disabled = false) => (
    <button
      type="button"
      className="tab"
      aria-current={route.view === view ? 'page' : undefined}
      disabled={disabled}
      onClick={() => go({ view, lesson: lesson?.id, part: part?.id })}
    >
      <Icon name={icon} size={16} />
      <span>{text}</span>
    </button>
  );

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-in">
          <a className="brand" href="#/" title="כריכה">
            <img src="/icon.svg" alt="" />
            <span>{title || 'AI לאדריכלים'}</span>
          </a>
          <nav className="tabs" aria-label="תצוגות">
            {tab('open', 'idea', 'פתיחה')}
            {tab('syllabus', 'doc', 'סילבוס')}
            {tab('map', 'map', 'מפת הקורס')}
            {tab('work', 'sheet', 'מערך הנושא', !lesson)}
            {tab('present', 'present', 'הקרנה', !part)}
          </nav>
          <div className="save" data-state={st.save} role="status">
            {!readOnly && st.save === 'saving' && 'שומר...'}
            {!readOnly && st.save === 'saved' && 'נשמר'}
            {!readOnly && st.save === 'error' && 'לא נשמר, מנסה שוב'}
          </div>
          {/* @ts-expect-error רכיב משותף מאפליקציית האפליקציות */}
          <ai-menu ref={menu} chat={SESSION}></ai-menu>
        </div>
      </header>

      {route.view === 'cover' ? (
        <Cover items={st.items} lessons={lessons} />
      ) : route.view === 'open' ? (
        <Open items={st.items} lessons={lessons} />
      ) : route.view === 'syllabus' ? (
        <Syllabus lessons={lessons} />
      ) : route.view === 'map' || !lesson ? (
        <CourseMap items={st.items} lessons={lessons} loaded={st.loaded} onAddLesson={addLesson} onAddPart={addPart} />
      ) : (
        <Workspace items={st.items} lessons={lessons} lesson={lesson} parts={parts} part={part} onAddLesson={addLesson} onAddPart={addPart} onRemove={remove} toolsActive={route.part === TOOLS.key} />
      )}

      {trash && <Trash items={st.items} deleted={deleted} onClose={() => setTrash(false)} />}
      {undo && (
        <div className="toast" role="status">
          <span>{undo.text}</span>
          <button type="button" className="press btn" onClick={() => { actions.remove(undo.id, false); setUndo(null); }}>ביטול</button>
        </div>
      )}
      <div className="commit num" aria-hidden="true">{__COMMIT__}</div>
    </div>
  );
}
