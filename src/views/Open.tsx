// פתיחה: למה ואיך. מפת הדפים ותפקיד כל אחד, והטקסטים של הכריכה בעריכה.
import { useState } from 'react';
import { actions, children, COURSE_ID, type FileRef, type Item } from '../store';
import { go, readOnly } from '../route';
import { Editable, Icon } from '../ui';
import { FileDialog, Files } from '../files';
import { courseText } from './Cover';

const PAGES = [
  { view: 'cover' as const, icon: 'cover', name: 'כריכה', role: 'מה זה, במבט אחד' },
  { view: 'map' as const, icon: 'map', name: 'מפת הקורס', role: 'כל השיעורים והחלקים, ומה עוד חסר' },
  { view: 'work' as const, icon: 'sheet', name: 'מערך השיעור', role: 'כותבים ועורכים: רעיון, הדגמה, טיפים' },
  { view: 'present' as const, icon: 'present', name: 'הקרנה', role: 'מלמדים: חלק אחד על כל המסך' },
];

export function Open({ items, lessons }: { items: Record<string, Item>; lessons: Item[] }) {
  const [shown, setShown] = useState<FileRef | null>(null);
  const course = items[COURSE_ID];
  const parts = lessons.flatMap((l) => children(items, 'part', l.id));
  const first = lessons[0];
  const firstPart = first ? children(items, 'part', first.id)[0] : undefined;
  const can = (v: string) => v === 'cover' || v === 'map' || (v === 'work' && !!first) || (v === 'present' && !!firstPart);

  return (
    <main className="app-main open">
      <section className="lens">
        <div className="lens-text">
          <h1 className="h1">שלד שמלמדים ממנו</h1>
          <p className="sub">כל חלק בשיעור בנוי משלושה: <b>רעיון</b>, <b>הדגמה</b> ו<b>טיפים</b>.</p>
        </div>
        <div className="counts">
          <span><b className="num">{lessons.length}</b> {lessons.length === 1 ? 'שיעור' : 'שיעורים'}</span>
          <span><b className="num">{parts.length}</b> {parts.length === 1 ? 'חלק' : 'חלקים'}</span>
        </div>
      </section>

      <div className="open-grid scroll-in">
        <section className="open-pages">
          <h2 className="block-h">מפת הדפים</h2>
          <ol className="page-list">
            {PAGES.map((p, i) => (
              <li key={p.view}>
                <button type="button" className="press page-card" disabled={!can(p.view)} onClick={() => go({ view: p.view, lesson: first?.id, part: firstPart?.id })}>
                  <span className="num big-n">{i + 1}</span>
                  <Icon name={p.icon} size={24} />
                  <b>{p.name}</b>
                  <span>{p.role}</span>
                </button>
              </li>
            ))}
          </ol>
        </section>

        <section className="open-text">
          <div className="block">
            <h2 className="block-h">חזון</h2>
            <Editable className="idea-text" value={courseText(course, 'vision')} onChange={(v) => actions.patchCourse({ vision: v })} placeholder="למה הקורס הזה" label="חזון" readOnly={readOnly} voice />
          </div>
          <div className="block">
            <h2 className="block-h">מטרה</h2>
            <Editable className="idea-text" value={courseText(course, 'goal')} onChange={(v) => actions.patchCourse({ goal: v })} placeholder="מה רוצים להשיג" label="מטרה" readOnly={readOnly} voice />
          </div>
          <div className="block">
            <h2 className="block-h">הייקו לכריכה</h2>
            <Editable className="haiku-text" value={courseText(course, 'haiku')} onChange={(v) => actions.patchCourse({ haiku: v })} placeholder="שלוש שורות קצרות" label="הייקו" readOnly={readOnly} />
          </div>
          <div className="block demo">
            <h2 className="block-h"><Icon name="demo" />קבצי הקורס</h2>
            {!readOnly && <p className="hint">סרטון שמועלה כאן, למשל סרטון היכרות, מופיע גם בכריכה.</p>}
            <Files itemId={COURSE_ID} readOnly={readOnly} onShow={setShown} />
          </div>
        </section>
      </div>
      {shown && <FileDialog file={shown} onClose={() => setShown(null)} />}
    </main>
  );
}
