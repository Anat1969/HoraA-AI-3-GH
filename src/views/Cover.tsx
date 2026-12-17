// כריכה: הרכיב המשותף <app-cover>. האמנות נבנית מהשלד עצמו: טור לכל שיעור, תא לכל חלק.
import { useEffect, useRef } from 'react';
import { children, COURSE_ID, type Item } from '../store';
import { fillOf, topicColor } from '../ui';
import { fileUrl, kindOf } from '../files';
import { IntroVideo } from '../intro';

export const DEFAULTS = {
  title: 'AI לאדריכלים',
  note: 'קורס מתקדמים',
  haiku: 'רַעְיוֹן אֶחָד\nמָסָךְ שֶׁמַּרְאֶה אוֹתוֹ\nוְטִיפּ שֶׁנִּשְׁאָר',
  vision: 'ללמד מתוך השלד עצמו: כל חלק הוא רעיון, הדגמה וטיפים.',
  goal: 'לרכז במקום אחד את כל מה שאני מלמדת בשיעור, ולערוך אותו תוך כדי.',
};
export const courseText = (course: Item | undefined, key: keyof typeof DEFAULTS) => course?.data[key] ?? DEFAULTS[key];

const HAIKU_SHEET = new CSSStyleSheet();
HAIKU_SHEET.replaceSync('.haiku { font-family: "Playpen Sans Hebrew", "IBM Plex Sans Hebrew", cursive; font-weight: 300; line-height: 1.9; }');

interface CoverElement extends HTMLElement { config: unknown }

export function Cover({ items, lessons }: { items: Record<string, Item>; lessons: Item[] }) {
  const ref = useRef<CoverElement>(null);
  const course = items[COURSE_ID];
  const video = (course?.data.files || []).find((f) => kindOf(f) === 'video');
  const config = JSON.stringify({
    name: courseText(course, 'title') || DEFAULTS.title,
    subtitle: courseText(course, 'note'),
    haiku: courseText(course, 'haiku').split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 3),
    vision: courseText(course, 'vision'),
    goal: courseText(course, 'goal'),
    open: { label: 'פתיחה', href: '#/open' },
    video: video ? { src: fileUrl(video), label: 'הסרטון' } : null,
    share: { title: courseText(course, 'title'), text: courseText(course, 'vision') },
    palette: { ink: '#1a1a18', paper: '#ffffff', accent: '#7a1f2b', marker: '#ffe45c' },
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const apply = () => {
      el.config = JSON.parse(config);
      // הייקו בכתב יד עם ניקוד: הרכיב המשותף סגור, ולכן הסגנון נכנס כגיליון מאומץ ששורד ציור מחדש.
      const root = el.shadowRoot;
      if (root && !root.adoptedStyleSheets.includes(HAIKU_SHEET)) root.adoptedStyleSheets = [...root.adoptedStyleSheets, HAIKU_SHEET];
    };
    if (customElements.get('app-cover')) apply(); else void customElements.whenDefined('app-cover').then(apply);
  }, [config]);

  const cols = lessons.slice(0, 8).map((l) => children(items, 'part', l.id).slice(0, 9));
  const ghost = cols.length === 0;
  const grid: (Item | null)[][] = ghost ? [[null, null, null, null], [null, null, null], [null, null, null, null, null]] : cols;
  const n = grid.length;
  const cw = Math.min(120, (520 - (n - 1) * 16) / n);
  const total = n * cw + (n - 1) * 16;
  const ch = 44;
  const rows = Math.max(...grid.map((g) => g.length), 1);
  const height = 16 + rows * (ch + 10);
  const pad = Math.max(48, (total - height) / 2 + 48);

  return (
    <main className="app-main cover">
      {/* @ts-expect-error רכיב משותף מאפליקציית האפליקציות */}
      <app-cover ref={ref}>
        <div slot="art" className="cover-art">
          <svg viewBox={`-48 ${-pad} ${total + 96} ${height + pad * 2}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label="השלד: טור לכל שיעור, תא לכל חלק">
            {grid.map((parts, ci) => {
              const x = total - (ci + 1) * cw - ci * 16;
              return (
                <g key={ci} className="art-col" style={{ animationDelay: `${ci * 0.12}s` }}>
                  <path d={`M${x} 0H${x + cw}`} stroke={ghost ? '#1a1a18' : topicColor(lessons[ci], ci)} strokeWidth="4" />
                  {parts.map((p, pi) => {
                    const y = 16 + pi * (ch + 10);
                    const f = p ? fillOf(p) : null;
                    const marks = [f?.idea, !!f?.demo, !!f?.tips];
                    return (
                      <g key={pi} className="art-cell" style={{ animationDelay: `${ci * 0.12 + pi * 0.07}s` }}>
                        <rect x={x} y={y} width={cw} height={ch} fill="#fff" stroke={ghost ? '#c9c8c2' : '#1a1a18'} strokeWidth="1.25" strokeDasharray={ghost ? '4 4' : undefined} />
                        {marks.map((on, mi) => (
                          <rect key={mi} x={x + cw - 18 - mi * 16} y={y + ch / 2 - 5} width="10" height="10"
                            fill={on ? (mi === 1 ? '#7a1f2b' : mi === 0 ? '#ffe45c' : '#1a1a18') : 'none'}
                            stroke={on ? (mi === 0 ? '#1a1a18' : 'none') : '#c9c8c2'} strokeWidth="1" />
                        ))}
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </svg>
        </div>
      {/* @ts-expect-error רכיב משותף */}
      </app-cover>
      <IntroVideo />
    </main>
  );
}
