// סרטון ההיכרות של האפליקציה (17.12.2026): בכריכה בקטן, מתנגן במקום, ועם כפתור הגדלה לחלון גדול.
// הקובץ נבנה ב-tools/video/make.sh ויושב ב-public/.
import { useEffect, useRef, useState } from 'react';
import { IconButton } from './ui';

export const INTRO = { src: '/intro.mp4', poster: '/intro-poster.jpg', title: 'סרטון על האפליקציה: החזון, המטרה והכלים' };

export function IntroVideo() {
  const small = useRef<HTMLVideoElement>(null);
  const [from, setFrom] = useState<number | null>(null); // בחלון הגדול: ממשיכים מהשנייה שבה עצרו בקטן

  const enlarge = () => {
    const v = small.current;
    setFrom(v ? v.currentTime : 0);
    v?.pause();
  };

  return (
    <>
      <figure className="intro-video">
        <video ref={small} src={INTRO.src} poster={INTRO.poster} controls preload="none" playsInline aria-label={INTRO.title} />
        <IconButton icon="full" label="הגדלת הסרטון" onClick={enlarge} />
        <figcaption>סרטון על האפליקציה</figcaption>
      </figure>
      {from !== null && <IntroDialog from={from} onClose={() => setFrom(null)} />}
    </>
  );
}

function IntroDialog({ from, onClose }: { from: number; onClose: () => void }) {
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [onClose]);
  return (
    <div className="veil" onClick={onClose}>
      <section className="dialog viewer" role="dialog" aria-label={INTRO.title} onClick={(e) => e.stopPropagation()}>
        <header className="dialog-head">
          <h2 className="h3">{INTRO.title}</h2>
          <IconButton icon="close" label="סגירה" onClick={onClose} />
        </header>
        <div className="view-body">
          <video className="view-media" src={INTRO.src} poster={INTRO.poster} controls autoPlay playsInline onLoadedMetadata={(e) => { if (from > 0) e.currentTarget.currentTime = from; }} />
        </div>
      </section>
    </div>
  );
}
