// דף הבית: מפת הקורס. כל שיעור הוא טור, כל חלק הוא שורה ממוספרת, כמו רשימת גיליונות.
import { actions, children, COURSE_ID, type Item } from '../store';
import { go, readOnly } from '../route';
import { Editable, Icon, Marks, fillOf, two } from '../ui';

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
  const tips = all.reduce((n, p) => n + fillOf(p).tips, 0);

  return (
    <main className="app-main map">
      <section className="lens">
        <div className="lens-text">
          <Editable className="h1" single value={course?.data.title ?? 'AI לאדריכלים'} onChange={(v) => actions.patchCourse({ title: v })} placeholder="שם הקורס" label="שם הקורס" readOnly={readOnly} />
          <Editable className="sub" value={course?.data.note ?? 'קורס מתקדמים'} onChange={(v) => actions.patchCourse({ note: v })} placeholder="שורה על הקורס" label="שורה על הקורס" readOnly={readOnly} voice />
        </div>
        {all.length > 0 && (
          <div className="counts" aria-label="מצב השלד">
            <span><b className="num">{lessons.length}</b> {lessons.length === 1 ? 'שיעור' : 'שיעורים'}</span>
            <span><b className="num">{all.length}</b> {all.length === 1 ? 'חלק' : 'חלקים'}</span>
            <span><b className="num">{tips}</b> {tips === 1 ? 'טיפ' : 'טיפים'}</span>
            {noIdea > 0 && <span className="lack"><b className="num">{noIdea}</b> בלי רעיון</span>}
            {noDemo > 0 ? <span className="lack"><b className="num">{noDemo}</b> בלי הדגמה</span> : <span className="full">לכל חלק יש הדגמה</span>}
          </div>
        )}
      </section>

      {lessons.length === 0 ? (
        <section className="empty">
          <h2 className="h2">{loaded ? 'השלד ריק. מתחילים משיעור ראשון.' : 'טוען את השלד מהענן...'}</h2>
          <div className="anatomy">
            <div><Icon name="idea" size={28} /><b>רעיון</b><span>מה החלק הזה מלמד</span></div>
            <div><Icon name="demo" size={28} /><b>הדגמה</b><span>קישור לאפליקציה שמראה אותו</span></div>
            <div><Icon name="tip" size={28} /><b>טיפים</b><span>מה שמוסיפים עם הזמן</span></div>
          </div>
          {!readOnly && loaded && <button type="button" className="press btn primary" onClick={onAddLesson}><Icon name="plus" size={16} />שיעור ראשון</button>}
        </section>
      ) : (
        <section className="columns scroll-in">
          {lessons.map((l, li) => {
            const parts = children(items, 'part', l.id);
            return (
              <article className="col" key={l.id}>
                <button type="button" className="col-head press" onClick={() => go({ view: 'work', lesson: l.id })}>
                  <span className="label">שיעור <span className="num">{two(li + 1)}</span></span>
                  <span className={l.data.title ? 'col-title' : 'col-title missing'}>{l.data.title || 'שיעור בלי שם'}</span>
                </button>
                <ol className="rows">
                  {parts.map((p, pi) => (
                    <li key={p.id}>
                      <button type="button" className="row press" onClick={() => go({ view: 'work', lesson: l.id, part: p.id })}>
                        <span className="num row-n">{two(pi + 1)}</span>
                        <span className={p.data.title ? 'row-t' : 'row-t missing'}>{p.data.title || 'חלק בלי שם'}</span>
                        <Marks part={p} />
                      </button>
                    </li>
                  ))}
                </ol>
                {!readOnly && <button type="button" className="press add" onClick={() => onAddPart(l.id)}><Icon name="plus" size={15} />חלק</button>}
              </article>
            );
          })}
          {!readOnly && (
            <button type="button" className="press col new-col" onClick={onAddLesson}><Icon name="plus" size={18} />שיעור</button>
          )}
        </section>
      )}
    </main>
  );
}
