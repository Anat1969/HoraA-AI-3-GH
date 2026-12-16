// תמונה של המסך הראשון לכל קישור, כדי לראות למה מתחברים.
// אפליקציה של ענת: תמונת המסגרת מאפליקציית האפליקציות. כל אתר אחר: צילום אוטומטי בשירות חינמי.
import { useEffect, useState } from 'react';
import { KEY, SUPA } from './store';
import { safeUrl } from './ui';

const SHARED = /(^|\.)(github\.com|claude\.ai|youtube\.com|youtu\.be|google\.com|canva\.com|notion\.so|figma\.com)$/i;
let covers: Promise<Map<string, string>> | null = null;

function loadCovers() {
  covers ||= fetch(`${SUPA}/rest/v1/aoa_apps?select=web:data->>websiteUrl,prev:data->>previewUrl,cover:data->>coverImage`, { headers: { apikey: KEY } })
    .then((r) => (r.ok ? r.json() : []))
    .then((rows: { web: string | null; prev: string | null; cover: string | null }[]) => {
      const map = new Map<string, string>();
      for (const r of rows) {
        if (!r.cover) continue;
        for (const u of [r.web, r.prev]) {
          try { const host = new URL(u || '').hostname.toLowerCase(); if (host && !SHARED.test(host)) map.set(host, r.cover); } catch { /* כתובת לא תקינה */ }
        }
      }
      return map;
    })
    .catch(() => new Map<string, string>());
  return covers;
}

/** סרטון ביוטיוב: התמונה הראשונה שלו, ישירות מיוטיוב. */
function youtube(href: string) {
  try {
    const u = new URL(href); const h = u.hostname.replace(/^www\.|^m\./, '');
    const id = h === 'youtu.be' ? u.pathname.slice(1) : h === 'youtube.com' ? (u.searchParams.get('v') || (u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/) || [])[1]) : '';
    return id && /^[\w-]{6,20}$/.test(id) ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : '';
  } catch { return ''; }
}

function candidates(href: string, own: string | undefined) {
  const yt = youtube(href);
  if (yt) own = yt;
  const shot = [
    `https://image.thum.io/get/width/800/crop/500/noanimate/${href}`,
    `https://s.wordpress.com/mshots/v1/${encodeURIComponent(href)}?w=800&h=500`,
  ];
  return own ? [own, ...shot] : shot;
}

export function Thumb({ url, label }: { url: string; label: string }) {
  const href = safeUrl(url);
  const [list, setList] = useState<string[]>([]);
  const [i, setI] = useState(0);

  useEffect(() => {
    setList([]); setI(0);
    if (!href) return;
    let live = true;
    const t = window.setTimeout(() => {
      void loadCovers().then((map) => { if (live) setList(candidates(href, map.get(new URL(href).hostname.toLowerCase()))); });
    }, 700); // מחכים שההקלדה תיעצר לפני שמבקשים צילום
    return () => { live = false; window.clearTimeout(t); };
  }, [href]);

  if (!href) return <span className="thumb none" aria-hidden="true" />;
  const src = list[i];
  return (
    <a className="thumb press" href={href} target="_blank" rel="noopener noreferrer" title={`פתיחה: ${label || href}`}>
      {src ? <img key={src} src={src} alt={`המסך הראשון של ${label || href}`} loading="lazy" referrerPolicy="no-referrer" onError={() => setI(i + 1)} /> : <span className="thumb-host num">{new URL(href).hostname}</span>}
    </a>
  );
}
