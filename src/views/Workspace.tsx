// מערך הנושא: רשימת החלקים בטור צד, וכל החלקים כגיליונות בדף אחד שגוללים בו. הכול נערך בלחיצה.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { actions, uid, type DemoLink, type FileRef, type Item, type Tip } from '../store';
import { FileDialog, Files } from '../files';
import { go, readOnly } from '../route';
import { Check, Editable, Icon, IconButton, Marks, PALETTE, Reorder, TOOLS, TOPIC_ICONS, isUrl, linkParts, shortUrl, topicColor, topicIcon, two } from '../ui';
import { Thumb } from '../thumbs';
import { Names, ToolsItem, hasTools } from '../tools';

interface Props {
  items: Record<string, Item>;
  lessons: Item[];
  lesson: Item;
  parts: Item[];
  part?: Item;
  onAddLesson: () => void;
  onAddPart: (lessonId: string) => void;
  onRemove: (it: Item) => void;
  toolsActive?: boolean;
}

export function Workspace({ lessons, lesson, parts, part, onAddLesson, onAddPart, onRemove, toolsActive }: Props) {
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [look, setLook] = useState(false);
  const li = lessons.indexOf(lesson);
  const color = topicColor(lesson, li);
  const covered = parts.filter((p) => p.data.done).length;

  return (
    <main className="app-main work" style={{ '--topic': color } as CSSProperties}>
      <nav className="lessons" aria-label="נושאים">
        {lessons.map((l, i) => (
          <button key={l.id} type="button" className="press chip topic-chip" style={{ '--topic': topicColor(l, i) } as CSSProperties} aria-pressed={l.id === lesson.id} onClick={() => go({ view: 'work', lesson: l.id })}>
            <Icon name={topicIcon(l)} size={15} />
            <span className="num">{two(i + 1)}</span>
            <span className="chip-t">{l.data.title || 'נושא בלי שם'}</span>
          </button>
        ))}
        {!readOnly && <IconButton icon="plus" label="נושא חדש" onClick={onAddLesson} />}
      </nav>

      <section className="lens topic-lens">
        <button type="button" className="press topic-badge" aria-expanded={look} disabled={readOnly} title="צבע ואייקון לנושא" aria-label="צבע ואייקון לנושא" onClick={() => setLook(!look)}>
          <Icon name={topicIcon(lesson)} size={28} />
          <span className="num">{two(li + 1)}</span>
        </button>
        <div className="lens-text">
          <Editable className="h2 topic-name" single value={lesson.data.title || ''} onChange={(v) => actions.patch(lesson.id, { title: v })} placeholder="שם הנושא" label="שם הנושא" readOnly={readOnly} />
          <div className="note-box"><Editable className="topic-note" value={lesson.data.note || ''} onChange={(v) => actions.patch(lesson.id, { note: v })} placeholder="על מה הנושא, במשפט" label="על הנושא" readOnly={readOnly} voice /></div>
        </div>
        {!readOnly && (
          <div className="tools">
            <Reorder side index={li} count={lessons.length} onMove={(to) => actions.move(lesson.id, to)} what="הנושא" />
            <IconButton icon="trash" label="מחיקת הנושא" onClick={() => { onRemove(lesson); go({ view: 'map' }); }} />
          </div>
        )}
        {look && !readOnly && (
          <div className="look" role="group" aria-label="צבע ואייקון לנושא">
            <span className="label">צבע</span>
            <span className="look-row">
              {PALETTE.map((c) => <button key={c} type="button" className="press swatch" style={{ background: c }} aria-pressed={c === color} aria-label={`צבע ${c}`} onClick={() => actions.patch(lesson.id, { color: c })} />)}
            </span>
            <span className="label">אייקון</span>
            <span className="look-row">
              {TOPIC_ICONS.map((ic) => <IconButton key={ic} icon={ic} label={`אייקון ${ic}`} pressed={ic === topicIcon(lesson)} onClick={() => actions.patch(lesson.id, { icon: ic })} />)}
            </span>
            <IconButton icon="close" label="סגירה" onClick={() => setLook(false)} />
          </div>
        )}
      </section>

      <div className="focus-aside">
        <div className="sheets scroll-in">
          {parts.map((p, i) => <Sheet key={p.id} part={p} index={i} prev={parts[i - 1]} next={parts[i + 1] || lesson} active={!toolsActive && p.id === part?.id} lessons={lessons} lesson={lesson} onRemove={onRemove} />)}
          {!parts.length && (
            <section className="sheet empty">
              <h2 className="h2">בנושא הזה עוד אין חלקים.</h2>
              {!readOnly && <button type="button" className="press btn primary" onClick={() => onAddPart(lesson.id)}><Icon name="plus" size={16} />חלק ראשון</button>}
            </section>
          )}
          {(!readOnly || hasTools(lesson)) && <Sheet key={`${lesson.id}-tools`} fixed part={lesson} index={parts.length} prev={parts[parts.length - 1]} active={!!toolsActive} lessons={lessons} lesson={lesson} onRemove={onRemove} />}
        </div>

        <aside className="index">
          <div className="label">חלקי הנושא: עברנו על <span className="num">{covered}</span> מתוך <span className="num">{parts.length}</span></div>
          <ol className="rows scroll-in" onDragLeave={() => setOver(null)}>
            {parts.map((p, i) => (
              <li
                key={p.id}
                className={`${p.data.done ? 'done' : ''} ${over === i && drag && drag !== p.id ? 'drop' : ''}`}
                draggable={!readOnly}
                onDragStart={(e) => { setDrag(p.id); e.dataTransfer.effectAllowed = 'move'; }}
                onDragOver={(e) => { e.preventDefault(); setOver(i); }}
                onDrop={(e) => { e.preventDefault(); if (drag) actions.move(drag, i); setDrag(null); setOver(null); }}
                onDragEnd={() => { setDrag(null); setOver(null); }}
              >
                <Check done={!!p.data.done} disabled={readOnly} onToggle={() => actions.patch(p.id, { done: !p.data.done })} />
                <button type="button" className="row press" aria-pressed={p.id === part?.id} onClick={() => go({ view: 'work', lesson: lesson.id, part: p.id })}>
                  <span className="num row-n">{two(i + 1)}</span>
                  <span className={p.data.title ? 'row-t' : 'row-t missing'}>{p.data.title || 'חלק בלי שם'}</span>
                  <Marks part={p} />
                </button>
                {!readOnly && <Reorder index={i} count={parts.length} onMove={(to) => actions.move(p.id, to)} what="החלק" />}
                <Names item={p} />
              </li>
            ))}
            <ToolsItem lesson={lesson} pressed={!!toolsActive} />
          </ol>
          {!readOnly && <button type="button" className="press add" onClick={() => onAddPart(lesson.id)}><Icon name="plus" size={15} />חלק</button>}
        </aside>
      </div>
    </main>
  );
}

interface SheetProps { part: Item; index: number; prev?: Item; next?: Item; active: boolean; fixed?: boolean; lessons: Item[]; lesson: Item; onRemove: (it: Item) => void }

function Sheet({ part, index, prev, next, active, fixed, lessons, lesson, onRemove }: SheetProps) {
  const links = part.data.links || [];
  const tips = part.data.tips || [];
  const [draft, setDraft] = useState('');
  const box = useRef<HTMLElement>(null);
  // החלק שנבחר ברשימה נגלל למקומו בדף.
  useEffect(() => { if (active) box.current?.scrollIntoView({ block: 'start', behavior: 'auto' }); }, [active]);
  const [editUrl, setEditUrl] = useState<string | null>(null);
  const [shown, setShown] = useState<FileRef | null>(null);
  const setLinks = (next: DemoLink[]) => actions.patch(part.id, { links: next });
  const setTips = (next: Tip[]) => actions.patch(part.id, { tips: next });
  // חץ על הדגמה: זז בתוך החלק, ובקצה עובר לחלק הסמוך (כולל "כלים לאדריכל").
  const nameOf = (it: Item) => (it.kind === 'lesson' ? TOOLS.title : it.data.title || 'חלק בלי שם');
  const moveLink = (n: number, dir: -1 | 1) => {
    const to = n + dir;
    if (to >= 0 && to < links.length) {
      const list = [...links]; [list[n], list[to]] = [list[to], list[n]];
      return setLinks(list);
    }
    const target = dir < 0 ? prev : next;
    if (!target) return;
    const theirs = target.data.links || [];
    actions.patch(target.id, { links: dir < 0 ? [...theirs, links[n]] : [links[n], ...theirs] });
    setLinks(links.filter((_, k) => k !== n));
  };
  const addTip = () => {
    if (!draft.trim()) return;
    setTips([...tips, { id: uid(), text: draft.trim() }]);
    setDraft('');
  };

  return (
    <section ref={box} className={`sheet${active ? ' active' : ''}${fixed ? ' fixed' : ''}`} id={fixed ? `tools-${part.id}` : `part-${part.id}`}>
      <header className="sheet-head">
        {fixed ? (
          <>
            <span className="big-n tools-n"><Icon name={TOOLS.icon} size={40} /></span>
            <h2 className="h1">{TOOLS.title}</h2>
            <span />
          </>
        ) : (
          <>
        <span className="num big-n">{two(index + 1)}</span>
        <Editable className="h1" single value={part.data.title || ''} onChange={(v) => actions.patch(part.id, { title: v })} placeholder="שם החלק" label="שם החלק" readOnly={readOnly} autoFocus={active && !part.data.title && !readOnly} />
        <div className="tools">
          <Check big done={!!part.data.done} disabled={readOnly} onToggle={() => actions.patch(part.id, { done: !part.data.done })} />
          <IconButton icon="present" label="הקרנת החלק" onClick={() => go({ view: 'present', lesson: lesson.id, part: part.id })} />
          {!readOnly && (
            <>
              {lessons.length > 1 && (
                <select className="field move" aria-label="העברה לנושא אחר" value={lesson.id} onChange={(e) => { actions.moveToLesson(part.id, e.target.value); go({ view: 'work', lesson: e.target.value, part: part.id }); }}>
                  {lessons.map((l, i) => <option key={l.id} value={l.id}>נושא {two(i + 1)} {l.data.title || ''}</option>)}
                </select>
              )}
              <IconButton icon="trash" label="מחיקת החלק" onClick={() => { onRemove(part); go({ view: 'work', lesson: lesson.id }); }} />
            </>
          )}
        </div>
          </>
        )}
      </header>

      <div className="block idea">
        <h3 className="block-h"><Icon name="idea" />רעיון</h3>
        <Editable className="idea-text" value={part.data.idea || ''} onChange={(v) => actions.patch(part.id, { idea: v })} placeholder={fixed ? 'מה האדריכל לוקח מהנושא הזה לעבודה' : 'מה החלק הזה מלמד'} label="הרעיון" readOnly={readOnly} voice />
      </div>

      <div className="block demo">
        <h3 className="block-h"><Icon name="demo" />הדגמה</h3>
        <ul className="links">
          {links.map((l, n) => {
            const { raw, name, href } = linkParts(l);
            const set = (label: string, url: string) => setLinks(links.map((x) => (x.id === l.id ? { ...x, label, url } : x)));
            const editing = !href || editUrl === l.id;
            return (
              <li key={l.id} className="link has-thumb">
                <Thumb url={raw} label={name} />
                <span className="link-text">
                  <Editable className="link-label" single value={name} onChange={(v) => (isUrl(v) && !raw ? set('', v.trim()) : set(v, raw))} placeholder="שם ההדגמה (לא חובה)" label="שם ההדגמה" readOnly={readOnly} />
                  {editing ? (
                    !readOnly && <Editable className="link-url" single ltr value={raw} onChange={(v) => { set(name, v.trim()); setEditUrl(null); }} placeholder="להדביק כאן כתובת: https://" label="כתובת ההדגמה" />
                  ) : (
                    <a className="link-addr num" dir="ltr" href={href} target="_blank" rel="noopener noreferrer" title="פתיחת האפליקציה">{shortUrl(href)}</a>
                  )}
                </span>
                {raw && !href && <span className="hint">הכתובת לא תקינה</span>}
                {!readOnly && href && !editing && <IconButton icon="pen" label="עריכת הכתובת" onClick={() => setEditUrl(l.id)} />}
                {!readOnly && (
                  <span className="reorder">
                    <IconButton className="mini" icon="up" label={n > 0 ? 'ההדגמה מוקדם יותר' : prev ? `העברה לחלק הקודם: ${nameOf(prev)}` : 'ההדגמה מוקדם יותר'} disabled={n === 0 && !prev} onClick={() => moveLink(n, -1)} />
                    <IconButton className="mini" icon="down" label={n < links.length - 1 ? 'ההדגמה מאוחר יותר' : next ? `העברה לחלק הבא: ${nameOf(next)}` : 'ההדגמה מאוחר יותר'} disabled={n === links.length - 1 && !next} onClick={() => moveLink(n, 1)} />
                  </span>
                )}
                {!readOnly && <IconButton icon="trash" label="מחיקת ההדגמה" onClick={() => setLinks(links.filter((x) => x.id !== l.id))} />}
              </li>
            );
          })}
        </ul>
        {!readOnly && <button type="button" className="press add" onClick={() => setLinks([...links, { id: uid(), label: '', url: '' }])}><Icon name="plus" size={15} />קישור להדגמה</button>}
        <Files itemId={part.id} readOnly={readOnly} onShow={setShown} noAdd />
        {shown && <FileDialog file={shown} onClose={() => setShown(null)} />}
      </div>

      <div className="block tips">
        <h3 className="block-h"><Icon name="tip" />טיפים <span className="num">{tips.length || ''}</span></h3>
        <ol className="tip-list">
          {tips.map((t, i) => (
            <li key={t.id} className="tip note">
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
