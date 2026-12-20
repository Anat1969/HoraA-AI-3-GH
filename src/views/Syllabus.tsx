// הסילבוס הכולל של הקורס, מוצג בשלבים בפתיחת הקורס.
// התוכן הועתק מילה במילה מהמסמך של ענת (20.12.2026), והוא החריג היחיד לכלל "הקוד מכיל רק טקסט של ממשק".
import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { Icon, two, topicColor, topicIcon } from '../ui';
import { actions, type Item } from '../store';
import { go, readOnly } from '../route';

const DOR = 'אדר׳ דור נצר';
const ANAT = 'אדר׳ ענת שטיבלמן';
const MEETINGS = [
  { kicker: 'מצב קיים', title: 'בניית אפליקציה לריכוז המידע התכנוני', by: ANAT, date: '20.12.26', day: '', text: 'איסוף נתוני גוש וחלקה, מידע סטטוטורי ומסמכים; הצגת האתר וסביבתו בתלת־ממד וריכוז המידע בממשק אינטראקטיבי אחד.' },
  { kicker: 'מצב מוצע', title: 'מזכויות בנייה לחלופות תכנוניות', by: ANAT, date: '27.12.26', day: '', text: 'חילוץ זכויות בנייה ממסמכי תב״ע ופיתוח אפליקציה מחוללת לבחינת חלופות בינוי לפי אחוזי בנייה, גובה ותכסית, ולהשוואה ביניהן.' },
  { kicker: 'AGENTIC MODELING', title: 'מידול תלת־ממדי באמצעות סוכני AI', by: DOR, date: '04.01.27', day: '(יום ב׳)', text: 'חיבור ChatGPT ו־Claude ל־Rhino ול־Revit באמצעות MCP, הבנת ההבדל בין פלאגינים לסוכנים ובניית סוכן מידול הפועל בשפה טבעית.' },
  { kicker: 'AGENTIC WORKFLOWS', title: 'ממידול סוכני לתהליכי עבודה חכמים', by: DOR, date: '10.01.27', day: '', text: 'חיבור מודלים, מסמכים ומקורות מידע באמצעות MCP, Connectors ו־Skills; חילוץ נתונים, ניתוח, בדיקה והפקת תוצרים בתהליכי עבודה מחוברים.' },
];
const TEACHERS = [DOR, ANAT];
const COLOR: Record<string, string> = { [ANAT]: '#7a1f2b', [DOR]: '#1f5fa8' };
const LAST = 2 + MEETINGS.length; // 0 כותרת, 1 מנחים, 2 עד 5 מפגשים, 6 התמונה כולה

export function Syllabus({ lessons }: { lessons: Item[] }) {
  const [step, setStep] = useState(0);
  const [pick, setPick] = useState(-1); // המפגש שמשייכים לו נושאים עכשיו
  const move = useCallback((d: number) => setStep((s) => Math.max(0, Math.min(LAST, s + d))), []);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input, textarea, button, a')) return;
      if (e.key === 'ArrowLeft' || e.key === ' ' || e.key === 'Enter' || e.key === 'PageDown') { e.preventDefault(); move(1); }
      if (e.key === 'ArrowRight' || e.key === 'PageUp') { e.preventDefault(); move(-1); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [move]);

  const focus = step >= 2 && step < LAST ? step - 2 : -1;
  const meetingsOf = (t: string) => MEETINGS.map((m, i) => ({ m, i })).filter((x) => x.m.by === t);

  return (
    <main className="app-main syl" data-step={step}>
      <header className="syl-bar">
        <span className="label">הסילבוס הכולל של הקורס</span>
        <div className="syl-ctl">
          <span className="num syl-count">{step} / {LAST}</span>
          <button type="button" className="press icon-btn" aria-label="השלב הקודם" title="השלב הקודם" disabled={step === 0} onClick={() => move(-1)}><Icon name="prev" /></button>
          <button type="button" className="press btn primary" disabled={step === LAST} onClick={() => move(1)}>הבא <Icon name="next" size={16} /></button>
          <button type="button" className="press btn" aria-pressed={step === LAST} onClick={() => setStep(step === LAST ? 0 : LAST)}>{step === LAST ? 'מההתחלה' : 'הכול'}</button>
        </div>
      </header>

      <div className="syl-body">
        <section className="syl-head">
          <p className="syl-over">קורס AI מתקדם לאדריכלים ומתכננים</p>
          <h1 className="syl-en" dir="ltr">FROM SITE TO SYSTEM</h1>
          <p className="syl-he">מהאתר למערכת</p>
          <p className="syl-sub">פיתוח תהליכי תכנון אדריכליים באמצעות AI</p>
          <p className="syl-meta"><span>4 מפגשים מעשיים</span><span className="num">19:00–21:00</span><span dir="ltr">Zoom</span></p>
        </section>

        <section className="syl-teachers" data-on={step >= 1} aria-hidden={step < 1}>
          <p className="label">בהנחיית</p>
          <div className="syl-tgrid">
            {TEACHERS.map((t, k) => (
              <div key={t} className="syl-teacher" style={{ '--who': COLOR[t], '--d': `${k * 180}ms` } as CSSProperties}>
                <h2>{t}</h2>
                <p className="syl-tm">מפגשים <span className="num">{meetingsOf(t).map((x) => x.i + 1).join(', ')}</span><span className="num">{meetingsOf(t).map((x) => x.m.date).join(' · ')}</span></p>
              </div>
            ))}
          </div>
        </section>

        <ol className="syl-list">
          {MEETINGS.map((m, i) => (
            <li key={m.title} className="syl-meet" data-on={step >= i + 2} data-focus={focus === i} data-dim={focus >= 0 && focus !== i} aria-hidden={step < i + 2} style={{ '--who': COLOR[m.by] } as CSSProperties}>
              <span className="num syl-n">{i + 1}</span>
              <div className="syl-mt">
                <p className="syl-kick">{m.kicker}</p>
                <h3>{m.title}</h3>
                <p className="syl-by"><b>{m.by}</b><span className="num">{m.date}</span>{m.day && <span>{m.day}</span>}</p>
                <p className="syl-text">{m.text}</p>
                {m.by === ANAT && (() => {
                  const mine = lessons.map((l, k) => ({ l, k })).filter((x) => x.l.data.meeting === i + 1);
                  const picking = pick === i && !readOnly;
                  if (!mine.length && readOnly) return null;
                  return (
                    <div className="syl-topics">
                      <span className="label">{picking ? 'לחיצה על נושא משייכת אותו למפגש' : 'הנושאים במפגש'}</span>
                      <div className="syl-chips">
                        {(picking ? lessons.map((l, k) => ({ l, k })) : mine).map(({ l, k }) => (
                          <button key={l.id} type="button" className="press chip topic-chip" style={{ '--topic': topicColor(l, k) } as CSSProperties}
                            aria-pressed={picking ? l.data.meeting === i + 1 : undefined}
                            title={picking ? 'שיוך למפגש' : 'מעבר לנושא'}
                            onClick={() => (picking ? actions.patch(l.id, { meeting: l.data.meeting === i + 1 ? 0 : i + 1 }) : go({ view: 'work', lesson: l.id }))}>
                            <Icon name={topicIcon(l)} size={15} />
                            <span className="num">{two(k + 1)}</span>
                            <span className="chip-t">{l.data.title || 'נושא בלי שם'}</span>
                          </button>
                        ))}
                        {!picking && !mine.length && <span className="hint">עוד לא שויכו נושאים</span>}
                        {!readOnly && <button type="button" className="press add" aria-pressed={picking} onClick={() => setPick(picking ? -1 : i)}>{picking ? 'סיום' : 'שיוך נושאים'}</button>}
                      </div>
                    </div>
                  );
                })()}
              </div>
            </li>
          ))}
        </ol>

        <div className="syl-foot">
          <p data-on={step >= LAST}>לפרטים נוספים: אתר התאחדות האדריכלים</p>
          <a className="press syl-src" href="/syllabus-source.jpg" target="_blank" rel="noopener" title="פתיחת המסמך המקורי">
            <img src="/syllabus-source.jpg" alt="המסמך המקורי של הקורס" loading="lazy" />
            <span><Icon name="image" size={16} /> המסמך המקורי</span>
          </a>
        </div>
      </div>
    </main>
  );
}
