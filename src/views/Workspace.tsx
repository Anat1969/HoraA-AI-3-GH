// מערך השיעור: רשימת החלקים בטור צד, והחלק הנבחר כגיליון גדול. הכול נערך בלחיצה.
import { useState } from 'react';
import { actions, uid, type DemoLink, type FileRef, type Item, type Tip } from '../store';
import { FileDialog, Files } from '../files';
import { go, readOnly } from '../route';
import { Editable, Icon, IconButton, Marks, safeUrl, two } from '../ui';

interface Props {
  items: Record<string, Item>;
  lessons: Item[];
  lesson: Item;
  parts: Item[];
  part?: Item;
  onAddLesson: () => void;
  onAddPart: (lessonId: string) => void;
  onRemove: (it: Item) => void;
}

export function Workspace({ lessons, lesson, parts, part, onAddLesson, onAddPart, onRemove }: Props) {
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const li = lessons.indexOf(lesson);

  return (
    <main className="app-main work">
      <section className="lens">
        <nav className="lessons" aria-label="שיעורים">
          {lessons.map((l, i) => (
            <button key={l.id} type="button" className="press chip" aria-pressed={l.id === lesson.id} title={l.data.title || 'שיעור בלי שם'} onClick={() => go({ view: 'work', lesson: l.id })}>
              שיעור <span className="num">{two(i + 1)}</span>
            </button>
          ))}
          {!readOnly && <IconButton icon="plus" label="שיעור חדש" onClick={onAddLesson} />}
        </nav>
        <div className="lens-text">
          <Editable className="h2" single value={lesson.data.title || ''} onChange={(v) => actions.patch(lesson.id, { title: v })} placeholder="שם השיעור" label="שם השיעור" readOnly={readOnly} />
          <Editable className="sub" value={lesson.data.note || ''} onChange={(v) => actions.patch(lesson.id, { note: v })} placeholder="על מה השיעור, במשפט" label="על השיעור" readOnly={readOnly} voice />
        </div>
        {!readOnly && (
          <div className="tools">
            <IconButton icon="up" label="השיעור מוקדם יותר" disabled={li === 0} onClick={() => actions.move(lesson.id, li - 1)} />
            <IconButton icon="down" label="השיעור מאוחר יותר" disabled={li === lessons.length - 1} onClick={() => actions.move(lesson.id, li + 1)} />
            <IconButton icon="trash" label="מחיקת השיעור" onClick={() => { onRemove(lesson); go({ view: 'map' }); }} />
          </div>
        )}
      </section>

      <div className="focus-aside">
        {part ? <Sheet key={part.id} part={part} index={parts.indexOf(part)} count={parts.length} lessons={lessons} lesson={lesson} onRemove={onRemove} /> : (
          <section className="sheet empty">
            <h2 className="h2">בשיעור הזה עוד אין חלקים.</h2>
            {!readOnly && <button type="button" className="press btn primary" onClick={() => onAddPart(lesson.id)}><Icon name="plus" size={16} />חלק ראשון</button>}
          </section>
        )}

        <aside className="index">
          <div className="label">חלקי השיעור <span className="num">{parts.length}</span></div>
          <ol className="rows scroll-in" onDragLeave={() => setOver(null)}>
            {parts.map((p, i) => (
              <li
                key={p.id}
                className={over === i && drag && drag !== p.id ? 'drop' : ''}
                draggable={!readOnly}
                onDragStart={(e) => { setDrag(p.id); e.dataTransfer.effectAllowed = 'move'; }}
                onDragOver={(e) => { e.preventDefault(); setOver(i); }}
                onDrop={(e) => { e.preventDefault(); if (drag) actions.move(drag, i); setDrag(null); setOver(null); }}
                onDragEnd={() => { setDrag(null); setOver(null); }}
              >
                <button type="button" className="row press" aria-pressed={p.id === part?.id} onClick={() => go({ view: 'work', lesson: lesson.id, part: p.id })}>
                  <span className="num row-n">{two(i + 1)}</span>
                  <span className={p.data.title ? 'row-t' : 'row-t missing'}>{p.data.title || 'חלק בלי שם'}</span>
                  <Marks part={p} />
                </button>
              </li>
            ))}
          </ol>
          {!readOnly && <button type="button" className="press add" onClick={() => onAddPart(lesson.id)}><Icon name="plus" size={15} />חלק</button>}
        </aside>
      </div>
    </main>
  );
}

interface SheetProps { part: Item; index: number; count: number; lessons: Item[]; lesson: Item; onRemove: (it: Item) => void }

function Sheet({ part, index, count, lessons, lesson, onRemove }: SheetProps) {
  const links = part.data.links || [];
  const tips = part.data.tips || [];
  const [draft, setDraft] = useState('');
  const [shown, setShown] = useState<FileRef | null>(null);
  const setLinks = (next: DemoLink[]) => actions.patch(part.id, { links: next });
  const setTips = (next: Tip[]) => actions.patch(part.id, { tips: next });
  const addTip = () => {
    if (!draft.trim()) return;
    setTips([...tips, { id: uid(), text: draft.trim() }]);
    setDraft('');
  };

  return (
    <section className="sheet scroll-in">
      <header className="sheet-head">
        <span className="num big-n">{two(index + 1)}</span>
        <Editable className="h1" single value={part.data.title || ''} onChange={(v) => actions.patch(part.id, { title: v })} placeholder="שם החלק" label="שם החלק" readOnly={readOnly} autoFocus={!part.data.title && !readOnly} />
        <div className="tools">
          <IconButton icon="present" label="הקרנת החלק" onClick={() => go({ view: 'present', lesson: lesson.id, part: part.id })} />
          {!readOnly && (
            <>
              <IconButton icon="up" label="החלק מוקדם יותר" disabled={index === 0} onClick={() => actions.move(part.id, index - 1)} />
              <IconButton icon="down" label="החלק מאוחר יותר" disabled={index === count - 1} onClick={() => actions.move(part.id, index + 1)} />
              {lessons.length > 1 && (
                <select className="field move" aria-label="העברה לשיעור אחר" value={lesson.id} onChange={(e) => { actions.moveToLesson(part.id, e.target.value); go({ view: 'work', lesson: e.target.value, part: part.id }); }}>
                  {lessons.map((l, i) => <option key={l.id} value={l.id}>שיעור {two(i + 1)}</option>)}
                </select>
              )}
              <IconButton icon="trash" label="מחיקת החלק" onClick={() => { onRemove(part); go({ view: 'work', lesson: lesson.id }); }} />
            </>
          )}
        </div>
      </header>

      <div className="block idea">
        <h3 className="block-h"><Icon name="idea" />רעיון</h3>
        <Editable className="idea-text" value={part.data.idea || ''} onChange={(v) => actions.patch(part.id, { idea: v })} placeholder="מה החלק הזה מלמד" label="הרעיון" readOnly={readOnly} voice />
      </div>

      <div className="block demo">
        <h3 className="block-h"><Icon name="demo" />הדגמה</h3>
        <ul className="links">
          {links.map((l) => {
            const href = safeUrl(l.url);
            return (
              <li key={l.id} className="link">
                <Editable className="link-label" single value={l.label} onChange={(v) => setLinks(links.map((x) => (x.id === l.id ? { ...x, label: v } : x)))} placeholder="שם ההדגמה" label="שם ההדגמה" readOnly={readOnly} />
                {!readOnly && <Editable className="link-url" single ltr value={l.url} onChange={(v) => setLinks(links.map((x) => (x.id === l.id ? { ...x, url: v.trim() } : x)))} placeholder="https://" label="כתובת ההדגמה" />}
                {href ? (
                  <a className="press btn primary" href={href} target="_blank" rel="noopener noreferrer"><Icon name="open" size={16} />פתיחה</a>
                ) : (
                  <span className="hint">{l.url ? 'הכתובת לא תקינה' : 'חסרה כתובת'}</span>
                )}
                {!readOnly && <IconButton icon="trash" label="מחיקת ההדגמה" onClick={() => setLinks(links.filter((x) => x.id !== l.id))} />}
              </li>
            );
          })}
        </ul>
        {!readOnly && <button type="button" className="press add" onClick={() => setLinks([...links, { id: uid(), label: '', url: '' }])}><Icon name="plus" size={15} />קישור להדגמה</button>}
        <Files itemId={part.id} readOnly={readOnly} onShow={setShown} />
        {shown && <FileDialog file={shown} onClose={() => setShown(null)} />}
      </div>

      <div className="block tips">
        <h3 className="block-h"><Icon name="tip" />טיפים <span className="num">{tips.length || ''}</span></h3>
        <ol className="tip-list">
          {tips.map((t, i) => (
            <li key={t.id} className="tip">
              <span className="num">{i + 1}</span>
              <Editable value={t.text} onChange={(v) => setTips(tips.map((x) => (x.id === t.id ? { ...x, text: v } : x)))} placeholder="טיפ" label="טיפ" readOnly={readOnly} />
              {!readOnly && <IconButton icon="trash" label="מחיקת הטיפ" onClick={() => setTips(tips.filter((x) => x.id !== t.id))} />}
            </li>
          ))}
        </ol>
        {!readOnly && (
          <div className="tip new">
            <Icon name="plus" size={15} />
            <Editable value={draft} onChange={setDraft} onEnter={addTip} placeholder="טיפ חדש" label="טיפ חדש" voice />
            <button type="button" className="press btn" disabled={!draft.trim()} onClick={addTip}>הוספה</button>
          </div>
        )}
      </div>
    </section>
  );
}
