// מצב הקרנה: חלק אחד על כל המסך. מלמדים מתוך השלד עצמו.
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { actions, type FileRef, type Item } from '../store';
import { canShow, FileThumb, FileView, fileUrl, kindIcon } from '../files';
import { go } from '../route';
import { Check, Icon, IconButton, Rich, TOOLS, linkParts, shortUrl, topicColor, topicIcon, two } from '../ui';
import { readOnly } from '../route';
import { Thumb } from '../thumbs';
import { hasTools } from '../tools';

interface Props { lesson: Item; lessonIndex: number; parts: Item[]; part?: Item; tools?: boolean }

export function Present({ lesson, lessonIndex, parts: realParts, part: realPart, tools }: Props) {
  // "כלים לאדריכל" הוא השקף האחרון של הנושא, כשיש בו תוכן. התוכן שלו שמור בשורת הנושא.
  const toolsSlide = useMemo<Item | null>(() => (hasTools(lesson) ? { ...lesson, data: { ...lesson.data, title: TOOLS.title } } : null), [lesson]);
  const parts = toolsSlide ? [...realParts, toolsSlide] : realParts;
  const part = tools && toolsSlide ? toolsSlide : realPart;
  const isTools = part === toolsSlide && !!toolsSlide;
  const slideId = (p: Item) => (p === toolsSlide ? TOOLS.key : p.id);
  const [tipsOn, setTipsOn] = useState(false);
  const [embed, setEmbed] = useState<string | null>(null);
  const [file, setFile] = useState<FileRef | null>(null);
  const i = part ? parts.indexOf(part) : -1;
  const to = (n: number) => { if (parts[n]) { setEmbed(null); setFile(null); go({ view: 'present', lesson: lesson.id, part: slideId(parts[n]) }); } };
  const exit = () => go({ view: 'work', lesson: lesson.id, part: part ? slideId(part) : undefined });

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); to(i + 1); }
      if (e.key === 'ArrowRight' || e.key === 'PageUp') { e.preventDefault(); to(i - 1); }
      if (e.key === 'Escape') { if (embed || file) { setEmbed(null); setFile(null); } else exit(); }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });

  if (!part) return null;
  const links = (part.data.links || []).filter((l) => linkParts(l).href);
  const files = part.data.files || [];
  const tips = (part.data.tips || []).filter((t) => t.text.trim());

  return (
    <div className={embed || file ? 'present with-embed' : 'present'} style={{ '--topic': topicColor(lesson, lessonIndex) } as CSSProperties}>
      <header className="present-bar">
        <span className="topic-tag"><Icon name={topicIcon(lesson)} size={18} />נושא <span className="num">{two(lessonIndex + 1)}</span></span>
        <span className="present-lesson">{lesson.data.title}</span>
        {!isTools && <Check big done={!!part.data.done} disabled={readOnly} onToggle={() => actions.patch(part.id, { done: !part.data.done })} />}
        <span className="num present-count">{two(i + 1)} / {two(parts.length)}</span>
        <IconButton icon="tip" label={tipsOn ? 'הסתרת הטיפים' : 'הצגת הטיפים'} pressed={tipsOn} onClick={() => setTipsOn(!tipsOn)} />
        <IconButton icon="full" label="מסך מלא" onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen?.(); }} />
        <IconButton icon="close" label="יציאה מההקרנה" onClick={exit} />
      </header>

      <main className="present-main">
        <section className="present-text" key={slideId(part)}>
          {isTools ? <span className="big-n"><Icon name={TOOLS.icon} size={56} /></span> : <span className="num big-n">{two(i + 1)}</span>}
          <h1 className="present-title">{part.data.title || 'חלק בלי שם'}</h1>
          {part.data.idea?.trim() && <p className="present-idea"><Rich text={part.data.idea} /></p>}
          {links.length + files.length > 0 && (
            <div className="present-links">
              {links.map((l) => {
                const { raw, name, href } = linkParts(l);
                if (!href) return null;
                return (
                  <span className="present-link" key={l.id}>
                    <Thumb url={raw} label={name} />
                    <a className="press btn primary" href={href} target="_blank" rel="noopener noreferrer"><Icon name="open" size={18} />{name || shortUrl(href)}</a>
                    <IconButton icon="embed" label="הצגה בתוך המסך" pressed={embed === href} onClick={() => { setFile(null); setEmbed(embed === href ? null : href); }} />
                  </span>
                );
              })}
              {files.map((f) => (canShow(f) ? (
                <span className="present-link" key={f.id}>
                  <FileThumb file={f} pressed={file?.id === f.id} onClick={() => { setEmbed(null); setFile(file?.id === f.id ? null : f); }} />
                  <button type="button" className="press btn file-btn" aria-pressed={file?.id === f.id} onClick={() => { setEmbed(null); setFile(file?.id === f.id ? null : f); }}><Icon name={kindIcon(f)} size={18} />{f.name}</button>
                </span>
              ) : (
                <a key={f.id} className="press btn file-btn" href={fileUrl(f)} download={f.name}><Icon name="download" size={18} />{f.name}</a>
              )))}
            </div>
          )}
          {tipsOn && (
            tips.length ? (
              <ol className="present-tips">
                {tips.map((t, n) => <li key={t.id}><span className="num">{n + 1}</span><span><Rich text={t.text} /></span></li>)}
              </ol>
            ) : <p className="hint">לחלק הזה עוד אין טיפים.</p>
          )}
        </section>
        {file && <section className="present-embed file"><FileView file={file} /></section>}
        {embed && (
          <section className="present-embed">
            <iframe src={embed} title="הדגמה" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads" />
            <p className="hint">אם המסגרת ריקה, האתר לא מאפשר הצגה פנימית. הכפתור הבורדו פותח אותו בלשונית.</p>
          </section>
        )}
      </main>

      <footer className="present-nav">
        <button type="button" className="press btn" disabled={i <= 0} onClick={() => to(i - 1)}><Icon name="prev" size={18} />הקודם</button>
        <div className="dots">
          {parts.map((p, n) => <button key={slideId(p)} type="button" className={p !== toolsSlide && p.data.done ? "press dot num done" : "press dot num"} aria-pressed={n === i} title={p.data.title || 'חלק בלי שם'} onClick={() => to(n)}>{p === toolsSlide ? <Icon name={TOOLS.icon} size={16} /> : two(n + 1)}</button>)}
        </div>
        <button type="button" className="press btn" disabled={i >= parts.length - 1} onClick={() => to(i + 1)}>הבא<Icon name="next" size={18} /></button>
      </footer>
    </div>
  );
}
