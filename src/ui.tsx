// רכיבים חוזרים: אייקוני קו בשפה אחת, טקסט שנערך בלחיצה, וסימן שלושת המרכיבים של חלק.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { Item } from './store';

const paths: Record<string, ReactNode> = {
  idea: <><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.500 1-2A6 6 0 0 0 12 3z" /></>,
  demo: <><rect x="3" y="4" width="18" height="13" /><path d="M10 8.500l5 2-5 2zM8 21h8" /></>,
  tip: <><path d="M5 4h14v12H9l-4 4z" /><path d="M9 9h6M9 12h4" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  trash: <><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></>,
  up: <path d="M12 19V5M6 11l6-6 6 6" />,
  down: <path d="M12 5v14M6 13l6 6 6-6" />,
  open: <><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 14v6H4V6h6" /></>,
  present: <><rect x="3" y="4" width="18" height="12" /><path d="M12 16v4M8 20h8" /></>,
  map: <><rect x="3" y="4" width="5" height="16" /><rect x="10" y="4" width="5" height="10" /><rect x="17" y="4" width="4" height="13" /></>,
  sheet: <><rect x="4" y="3" width="16" height="18" /><path d="M8 8h8M8 12h8M8 16h5" /></>,
  mic: <><rect x="9" y="3" width="6" height="11" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>,
  close: <path d="M5 5l14 14M19 5L5 19" />,
  next: <path d="M15 5l-7 7 7 7" />,
  prev: <path d="M9 5l7 7-7 7" />,
  restore: <><path d="M4 12a8 8 0 1 0 2.500-5.800" /><path d="M4 4v5h5" /></>,
  full: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  image: <><rect x="3" y="4" width="18" height="16" /><path d="M3 16l5-5 4 4 3-3 6 6" /><path d="M15 9h.01" /></>,
  video: <><rect x="3" y="5" width="13" height="14" /><path d="M16 10l5-3v10l-5-3z" /></>,
  audio: <path d="M4 10v4M8 6v12M12 9v6M16 4v16M20 10v4" />,
  doc: <><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5M9 13h7M9 17h5" /></>,
  slides: <><rect x="3" y="4" width="18" height="12" /><path d="M7 12V9M12 12V8M17 12v-2M12 16v4M8 20h8" /></>,
  file: <><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5" /></>,
  upload: <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />,
  download: <path d="M12 4v12M7 11l5 5 5-5M4 20h16" />,
  share: <><path d="M12 15V3M8 7l4-4 4 4" /><path d="M5 11v9h14v-9" /></>,
  check: <path d="M5 12.5l4.5 4.5L19 7" />,
  building: <><path d="M5 21V5h9v16M14 10h5v11M3 21h18" /><path d="M8 9h3M8 13h3M8 17h3" /></>,
  grid: <><rect x="4" y="4" width="16" height="16" /><path d="M4 12h16M12 4v16" /></>,
  pen: <><path d="M4 20l1-5L16 4l4 4L9 19z" /><path d="M14 6l4 4" /></>,
  cube: <><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" /><path d="M4 7.5l8 4.5 8-4.5M12 12v9" /></>,
  chat: <><path d="M4 5h16v11H10l-5 4v-4H4z" /></>,
  eye: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><rect x="10" y="10" width="4" height="4" /></>,
  layers: <><path d="M12 3l9 5-9 5-9-5z" /><path d="M3 12l9 5 9-5M3 16l9 5 9-5" /></>,
  compass: <><path d="M12 3v3M7 21l5-15 5 15M9 15h6" /></>,
  code: <path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13 5l-2 14" />,
  cover: <><rect x="4" y="3" width="16" height="18" /><path d="M8 3v18M12 9h4" /></>,
  embed: <><rect x="3" y="4" width="18" height="16" /><path d="M3 9h18" /></>,
};

export function Icon({ name, size = 18 }: { name: keyof typeof paths | string; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="square" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

export function IconButton({ icon, label, onClick, pressed, disabled, className = '' }: { icon: string; label: string; onClick: () => void; pressed?: boolean; disabled?: boolean; className?: string }) {
  return (
    <button type="button" className={`press icon-btn ${className}`} title={label} aria-label={label} aria-pressed={pressed} disabled={disabled} onClick={onClick}>
      <Icon name={icon} />
    </button>
  );
}

/** חיצים קטנים לשינוי סדר. אותו רכיב לחלקים ולנושאים. */
export function Reorder({ index, count, onMove, what, side }: { index: number; count: number; onMove: (to: number) => void; what: string; side?: boolean }) {
  return (
    <span className={side ? 'reorder side' : 'reorder'}>
      <IconButton className="mini" icon={side ? 'prev' : 'up'} label={`${what} מוקדם יותר`} disabled={index === 0} onClick={() => onMove(index - 1)} />
      <IconButton className="mini" icon={side ? 'next' : 'down'} label={`${what} מאוחר יותר`} disabled={index === count - 1} onClick={() => onMove(index + 1)} />
    </span>
  );
}

// סדר הקשת בענן, מאדום והלאה. כל גוון כהה מספיק לטקסט לבן.
/** החלק הקבוע שבסוף כל נושא. התוכן שלו נשמר בשורת הנושא עצמה (idea, links, tips, files). */
export const TOOLS = { key: 'tools', title: 'כלים לאדריכל', icon: 'compass' };
export const PALETTE = ['#c0322b', '#c75a0e', '#a67c00', '#1f7a3f', '#0f7a80', '#1f5fa8', '#3d3fa3', '#7a2f96'];
export const TOPIC_ICONS = ['sheet', 'building', 'grid', 'pen', 'cube', 'layers', 'compass', 'code', 'chat', 'eye', 'image', 'video', 'slides', 'idea'];
/** צבע ואייקון של נושא. בלי בחירה: צבע לפי המקום בסדר, ואייקון גיליון. */
export const topicColor = (lesson: Item | undefined, index: number) => lesson?.data.color || PALETTE[((index % PALETTE.length) + PALETTE.length) % PALETTE.length];
export const topicIcon = (lesson: Item | undefined) => (lesson?.data.icon && TOPIC_ICONS.includes(lesson.data.icon) ? lesson.data.icon : 'sheet');

/** וי "עברנו על החלק". מלא בצבע הנושא כשסומן. */
export function Check({ done, onToggle, disabled, big }: { done: boolean; onToggle: () => void; disabled?: boolean; big?: boolean }) {
  const label = done ? 'עברנו על החלק. לחיצה מבטלת' : 'סימון שעברנו על החלק';
  return (
    <button type="button" className={big ? 'check press big' : 'check press'} role="checkbox" aria-checked={done} aria-label={label} title={label} disabled={disabled} onClick={onToggle}>
      {done && <Icon name="check" size={big ? 20 : 14} />}
      {big && <span>{done ? 'עברנו' : 'לסמן שעברנו'}</span>}
    </button>
  );
}

/** טקסט לתצוגה: **מודגש** ו-==מרקר==. */
export function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*\n]+\*\*|==[^=\n]+==)/g);
  return <>{parts.map((p, i) => (p.startsWith('**') && p.endsWith('**') && p.length > 4 ? <strong key={i}>{p.slice(2, -2)}</strong> : p.startsWith('==') && p.endsWith('==') && p.length > 4 ? <mark key={i}>{p.slice(2, -2)}</mark> : p))}</>;
}

export const two = (n: number) => String(n).padStart(2, '0');

/** רק קישורי רשת נפתחים. כל דבר אחר מוחזר ריק. */
/** נראה כמו כתובת: בלי רווחים, עם http או עם נקודה ושם מתחם. */
export const isUrl = (t: string | undefined) => /^(https?:\/\/\S+|(www\.)?[\w-]+(\.[\w-]+)+(\/\S*)?)$/i.test((t || '').trim());
/** קישור כמו שהוא נכתב בפועל: כתובת שהודבקה בשדה השם נחשבת כתובת. */
export function linkParts(l: { label: string; url: string }) {
  const inName = !l.url.trim() && isUrl(l.label);
  const raw = inName ? l.label.trim() : l.url;
  return { raw, name: inName ? '' : l.label, href: safeUrl(raw) };
}
/** כתובת לקריאה: בלי https ובלי לוכסן בסוף. */
export const shortUrl = (href: string) => href.replace(/^https?:\/\//i, '').replace(/\/$/, '');

export function safeUrl(raw: string | undefined): string {
  const t = (raw || '').trim();
  if (!t) return '';
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`;
  try {
    const u = new URL(withScheme);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch { return ''; }
}

export interface Fill { idea: boolean; demo: number; tips: number }
export function fillOf(part: Item): Fill {
  return {
    idea: !!part.data.idea?.trim(),
    demo: (part.data.links || []).filter((l) => linkParts(l).href).length + (part.data.files || []).length,
    tips: (part.data.tips || []).filter((t) => t.text.trim()).length,
  };
}

/** הסימן הקבוע של חלק: רעיון, הדגמה, טיפים. מלא כשקיים, חיוור כשחסר. */
export function Marks({ part }: { part: Item }) {
  const f = fillOf(part);
  return (
    <span className="marks">
      <span className={f.idea ? 'mark on' : 'mark'} title={f.idea ? 'יש רעיון' : 'חסר רעיון'}><Icon name="idea" size={15} /></span>
      <span className={f.demo ? 'mark on demo' : 'mark'} title={f.demo ? `הדגמות: ${f.demo}` : 'חסרה הדגמה'}><Icon name="demo" size={15} />{f.demo > 1 && <b className="num">{f.demo}</b>}</span>
      <span className={f.tips ? 'mark on' : 'mark'} title={f.tips ? `טיפים: ${f.tips}` : 'אין טיפים'}><Icon name="tip" size={15} />{f.tips > 0 && <b className="num">{f.tips}</b>}</span>
    </span>
  );
}

type Recognition = { lang: string; continuous: boolean; interimResults: boolean; start(): void; stop(): void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };
const Rec = typeof window !== 'undefined' ? ((window as unknown as Record<string, unknown>).SpeechRecognition || (window as unknown as Record<string, unknown>).webkitSpeechRecognition) as (new () => Recognition) | undefined : undefined;

interface EditableProps {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  label: string;
  className?: string;
  readOnly?: boolean;
  /** שורה אחת: Enter מסיים. */
  single?: boolean;
  voice?: boolean;
  onEnter?: () => void;
  ltr?: boolean;
  autoFocus?: boolean;
}

/** טקסט שנערך בלחיצה עליו. אין מצב עריכה: כותבים, וזה נשמר. */
export function Editable({ value, onChange, placeholder, label, className = '', readOnly, single, voice, onEnter, ltr, autoFocus }: EditableProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const rec = useRef<Recognition | null>(null);
  const [on, setOn] = useState(false);
  const [note, setNote] = useState('');

  const fit = () => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  };
  useLayoutEffect(fit, [value]);
  useEffect(() => {
    window.addEventListener('resize', fit);
    document.fonts?.ready.then(fit).catch(() => undefined);
    return () => { window.removeEventListener('resize', fit); rec.current?.stop(); };
  }, []);

  if (readOnly) return value.trim() ? <div className={`ro ${className}`} dir={ltr ? 'ltr' : undefined}>{ltr ? value : <Rich text={value} />}</div> : null;

  const toggleVoice = () => {
    if (rec.current) { rec.current.stop(); return; }
    if (!Rec) { setNote('הדפדפן הזה לא מתמלל. אפשר להכתיב מהמיקרופון במקלדת של הטלפון.'); return; }
    const r = new Rec();
    const base = value ? value.replace(/\s*$/, ' ') : '';
    r.lang = 'he-IL'; r.continuous = true; r.interimResults = true;
    r.onresult = (e) => {
      let text = '';
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
      onChange((base + text).replace(/[ \t]+/g, ' ').trimStart());
    };
    r.onerror = () => setNote('התמלול נעצר. אפשר לנסות שוב.');
    r.onend = () => { rec.current = null; setOn(false); };
    try { r.start(); rec.current = r; setOn(true); setNote(''); } catch { setNote('לא הצלחתי להפעיל הקלטה.'); }
  };

  return (
    <span className={`editable ${voice ? 'has-voice' : ''}`}>
      <textarea
        ref={ref}
        className={`edit ${className}`}
        value={value}
        rows={1}
        dir={ltr ? 'ltr' : 'rtl'}
        placeholder={placeholder}
        aria-label={label}
        autoFocus={autoFocus}
        spellCheck={!ltr}
        onChange={(e) => onChange(single ? e.target.value.replace(/\n/g, ' ') : e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (single || onEnter) && !e.shiftKey) {
            e.preventDefault();
            if (onEnter) onEnter(); else e.currentTarget.blur();
          }
        }}
      />
      {voice && (
        <button type="button" className="press icon-btn voice-btn" aria-pressed={on} title={on ? 'עצירת ההקלטה' : 'הקלטה ותמלול'} aria-label={on ? 'עצירת ההקלטה' : 'הקלטה ותמלול'} onMouseDown={(e) => e.preventDefault()} onClick={toggleVoice}>
          <Icon name="mic" size={16} />
        </button>
      )}
      {note && <span className="voice-note" role="status">{note}</span>}
    </span>
  );
}
