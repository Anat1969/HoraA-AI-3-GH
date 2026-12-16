// מפת הקורס: כל נושא הוא טור בצבע שלו, כל חלק הוא שורה ממוספרת, כמו רשימת גיליונות.
import type { CSSProperties } from 'react';
import { actions, children, COURSE_ID, type Item } from '../store';
import { go, readOnly } from '../route';
import { Check, Editable, Icon, Marks, Reorder, TOOLS, fillOf, topicColor, topicIcon, two } from '../ui';
import { DEFAULTS } from './Cover';

interface Props {
  items: Record<string, Item>;
  lessons: Item[];
  loaded: boolean;
  onAddLesson: () => void;
  onAddPart: (lessonId: string) => void;
}

export function CourseMap({ items, lessons, loaded, onAddLesson, onAddPart }: Props) {
  const course = items[COURSE_ID];
  const all = lessons.flatMap((l) => children(items, 'part', l.id));
  const noDemo = all.filter((p) => !fillOf(p).demo).length;
  const noIdea = all.filter((p) => !fillOf(p).idea).length;
  const done = all.filter((p) => p.data.done).length;

  return (
    <main className="app-main map">
      <section className="lens">
        <div className="lens-text">
          <Editable className="h1" single value={course?.data.title ?? DEFAULTS.title} onChange={(v) => actions.patchCourse({ title: v })} placeholder="שם הקורס" label="שם הקורס" readOnly={readOnly} />
          <Editable className="sub" value={course?.data.note ?? DEFAULTS.note} onChange={(v) => actions.patchCourse({ note: v })} placeholder="שורה על הקורס" label="שורה על הקורס" readOnly={readOnly} voice />
        </div>
        {all.length > 0 && (
          <div className="counts" aria-label="מצב השלד">
            <span><b className="num">{lessons.length}</b> {lessons.length === 1 ? 'נושא' : 'נושאים'}</span>
            <span><b className="num">{all.length}</b> {all.length === 1 ? 'חלק' : 'חלקים'}</span>
            <span className={done === all.length ? 'full' : ''}><b className="num">{done}</b> עברנו</span>
            {noIdea > 0 && <span className="lack"><b className="num">{noIdea}</b> בלי רעיון</span>}
            {noDemo > 0 && <span className="lack"><b className="num">{noDemo}</b> בלי הדגמה</span>}
          </div>
        )}
      </section>

      {lessons.length === 0 ? (
        <section className="empty">
          <h2 className="h2">{loaded ? 'השלד ריק. מתחילים מנושא ראשון.' : 'טוען את השלד מהענן...'}</h2>
          <div className="anatomy">
            <div><Icon name="idea" size={28} /><b>רעיון</b><span>מה החלק הזה מלמד</span></div>
            <div><Icon name="demo" size={28} /><b>הדגמה</b><span>קישור או קובץ שמראה אותו</span></div>
            <div><Icon name="tip" size={28} /><b>טיפים</b><span>מה שמוסיפים עם הזמן</span></div>
          </div>
          {!readOnly && loaded && <button type="button" className="press btn primary" onClick={onAddLesson}><Icon name="plus" size={16} />נושא ראשון</button>}
        </section>
      ) : (
        <section className="columns scroll-in">
          {lessons.map((l, li) => {
            const parts = children(items, 'part', l.id);
            const covered = parts.filter((p) => p.data.done).length;
            return (
              <article className="col" key={l.id} style={{ '--topic': topicColor(l, li) } as CSSProperties}>
                <button type="button" className="col-head press" onClick={() => go({ view: 'work', lesson: l.id })}>
                  <span className="topic-tag"><Icon name={topicIcon(l)} size={18} />נושא <span className="num">{two(li + 1)}</span>{parts.length > 0 && <span className="num topic-progress">{covered}/{parts.length}</span>}</span>
                  <span className={l.data.title ? 'col-title' : 'col-title missing'}>{l.data.title || 'נושא בלי שם'}</span>
                </button>
                {!readOnly && <Reorder side index={li} count={lessons.length} onMove={(to) => actions.move(l.id, to)} what="הנושא" />}
                <ol className="rows">
                  {parts.map((p, pi) => (
                    <li key={p.id} className={p.data.done ? 'done' : ''}>
                      <Check done={!!p.data.done} disabled={readOnly} onToggle={() => actions.patch(p.id, { done: !p.data.done })} />
                      <button type="button" className="row press" onClick={() => go({ view: 'work', lesson: l.id, part: p.id })}>
                        <span className="num row-n">{two(pi + 1)}</span>
                        <span className={p.data.title ? 'row-t' : 'row-t missing'}>{p.data.title || 'חלק בלי שם'}</span>
                        <Marks part={p} />
                      </button>
                      {!readOnly && <Reorder index={pi} count={parts.length} onMove={(to) => actions.move(p.id, to)} what="החלק" />}
                    </li>
                  ))}
                </ol>
                <button type="button" className="row press tools-row" onClick={() => go({ view: 'work', lesson: l.id, part: TOOLS.key })}>
                  <Icon name={TOOLS.icon} size={16} />
                  <span className="row-t">{TOOLS.title}</span>
                  <Marks part={l} />
                </button>
                {!readOnly && <button type="button" className="press add" onClick={() => onAddPart(l.id)}><Icon name="plus" size={15} />חלק</button>}
              </article>
            );
          })}
          {!readOnly && (
            <button type="button" className="press col new-col" onClick={onAddLesson}><Icon name="plus" size={18} />נושא</button>
          )}
        </section>
      )}
    </main>
  );
}
