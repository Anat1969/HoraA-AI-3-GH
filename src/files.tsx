// קבצים מצורפים: מסמך, סרטון, תמונה, מצגת, כל פורמט. העלאה לענן בלי התחברות, ותצוגה בתוך המסך כשאפשר.
import { useRef, useState } from 'react';
import { actions, COURSE_ID, flushNow, KEY, SUPA, uid, useStore, type FileRef } from './store';
import { Editable, Icon, IconButton } from './ui';

export const MAX_BYTES = 100 * 1024 * 1024;
export const fileUrl = (f: FileRef) => `${SUPA}/storage/v1/object/public/horaa-files/${f.path}`;

export type FileKind = 'image' | 'video' | 'audio' | 'pdf' | 'office' | 'other';
export function kindOf(f: FileRef): FileKind {
  const ext = (f.name.split('.').pop() || '').toLowerCase();
  if (f.type.startsWith('image/')) return 'image';
  if (f.type.startsWith('video/') || ['mp4', 'webm', 'mov', 'm4v'].includes(ext)) return 'video';
  if (f.type.startsWith('audio/')) return 'audio';
  if (f.type === 'application/pdf' || ext === 'pdf') return 'pdf';
  if (['ppt', 'pptx', 'pps', 'ppsx', 'doc', 'docx', 'xls', 'xlsx'].includes(ext)) return 'office';
  return 'other';
}
const KIND_ICON: Record<FileKind, string> = { image: 'image', video: 'video', audio: 'audio', pdf: 'doc', office: 'slides', other: 'file' };
const KIND_NAME: Record<FileKind, string> = { image: 'תמונה', video: 'סרטון', audio: 'הקלטה', pdf: 'מסמך PDF', office: 'מסמך Office', other: 'קובץ' };
/** התמונה הראשונה של קובץ: תמונה כמו שהיא, סרטון בפריים הראשון שלו. */
export function FileThumb({ file, onClick, pressed }: { file: FileRef; onClick?: () => void; pressed?: boolean }) {
  const k = kindOf(file);
  if (k !== 'image' && k !== 'video') return null;
  const url = fileUrl(file);
  return (
    <button type="button" className="thumb press file-thumb" aria-pressed={pressed} title={`הצגה: ${file.name}`} aria-label={`הצגה: ${file.name}`} onClick={onClick}>
      {k === 'image' ? <img src={url} alt="" loading="lazy" /> : <><video src={`${url}#t=0.1`} preload="metadata" muted playsInline tabIndex={-1} /><span className="thumb-play"><Icon name="video" size={18} /></span></>}
    </button>
  );
}
export const kindIcon = (f: FileRef) => KIND_ICON[kindOf(f)];
export const canShow = (f: FileRef) => kindOf(f) !== 'other';

export function sizeText(n: number) {
  if (n >= 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(n / 1024))} KB`;
}

function upload(itemId: string, file: File, onProgress: (p: number) => void): Promise<FileRef> {
  return new Promise((resolve, reject) => {
    void (async () => {
      try {
        const res = await fetch(`${SUPA}/functions/v1/horaa-upload`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', apikey: KEY },
          body: JSON.stringify({ item: itemId, name: file.name, size: file.size }),
        });
        if (!res.ok) throw new Error(res.status === 413 ? 'big' : res.status === 429 ? 'rate' : 'sign');
        const { path, token } = (await res.json()) as { path: string; token: string };
        const xhr = new XMLHttpRequest();
        xhr.open('PUT', `${SUPA}/storage/v1/object/upload/sign/horaa-files/${path}?token=${encodeURIComponent(token)}`);
        xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
        xhr.setRequestHeader('x-upsert', 'false');
        xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded / e.total); };
        xhr.onload = () => (xhr.status >= 200 && xhr.status < 300
          ? resolve({ id: uid(), name: file.name, path, type: file.type || '', size: file.size })
          : reject(new Error(xhr.status === 413 ? 'big' : 'put')));
        xhr.onerror = () => reject(new Error('net'));
        xhr.send(file);
      } catch (e) { reject(e as Error); }
    })();
  });
}

const ERR: Record<string, string> = {
  big: 'הקובץ גדול מהמותר באחסון. לקובץ כזה עדיף קישור (YouTube או Drive) בשדה הקישור.',
  rate: 'יותר מדי פעולות בדקה. אפשר לנסות שוב עוד רגע.',
  net: 'אין חיבור לרשת. הקובץ לא עלה.',
};

/** noAdd: בלי הוספה ובלי הסרה. קובץ שכבר קיים ממשיך להופיע (ענת, 16.12.2026: בנושאים מספיקים קישורים). */
interface Props { itemId: string; readOnly: boolean; onShow: (f: FileRef) => void; shown?: string | null; noAdd?: boolean }

/** רשימת הקבצים של פריט, עם העלאה בלחיצה או בגרירה. אותו רכיב לחלק ולקורס. */
export function Files({ itemId, readOnly: ro, onShow, shown, noAdd }: Props) {
  const readOnly = ro || !!noAdd;
  const st = useStore();
  const files = st.items[itemId]?.data.files || [];
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<{ name: string; p: number } | null>(null);
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);

  const setFiles = (next: FileRef[]) => (itemId === COURSE_ID ? actions.patchCourse({ files: next }) : actions.patch(itemId, { files: next }));

  const add = async (list: FileList | null) => {
    if (!list || !list.length || readOnly) return;
    setError('');
    if (itemId === COURSE_ID && !st.items[COURSE_ID]) actions.patchCourse({});
    await flushNow();
    let current = files;
    for (const file of Array.from(list)) {
      if (file.size > MAX_BYTES) { setError(`"${file.name}" גדול מ-100MB. לקובץ כזה עדיף קישור (YouTube או Drive) בשדה הקישור.`); continue; }
      setBusy({ name: file.name, p: 0 });
      try {
        const ref = await upload(itemId, file, (p) => setBusy({ name: file.name, p }));
        current = [...current, ref];
        setFiles(current);
      } catch (e) {
        setError(ERR[(e as Error).message] || `"${file.name}" לא עלה. אפשר לנסות שוב.`);
      }
    }
    setBusy(null);
    if (input.current) input.current.value = '';
  };

  if (readOnly && !files.length) return null;

  return (
    <div
      className={over ? 'files over' : 'files'}
      onDragOver={(e) => { if (!readOnly && e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true); } }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { if (readOnly) return; e.preventDefault(); setOver(false); void add(e.dataTransfer.files); }}
    >
      <ul className="links">
        {files.map((f) => (
          <li key={f.id} className={kindOf(f) === 'image' || kindOf(f) === 'video' ? 'link file has-thumb' : 'link file'}>
            <FileThumb file={f} pressed={shown === f.id} onClick={() => onShow(f)} />
            <span className="file-name" title={KIND_NAME[kindOf(f)]}>
              <Icon name={kindIcon(f)} />
              <Editable className="link-label" single value={f.name} onChange={(v) => setFiles(files.map((x) => (x.id === f.id ? { ...x, name: v } : x)))} placeholder="שם הקובץ" label="שם הקובץ" readOnly={ro} />
            </span>
            <span className="hint num">{sizeText(f.size)}</span>
            {canShow(f) ? (
              <button type="button" className="press btn primary" aria-pressed={shown === f.id} onClick={() => onShow(f)}><Icon name={kindIcon(f)} size={16} />הצגה</button>
            ) : (
              <a className="press btn primary" href={fileUrl(f)} target="_blank" rel="noopener noreferrer" download={f.name}><Icon name="download" size={16} />הורדה</a>
            )}
            {!readOnly && <IconButton icon="trash" label="הסרת הקובץ" onClick={() => setFiles(files.filter((x) => x.id !== f.id))} />}
          </li>
        ))}
      </ul>
      {busy && (
        <div className="progress" role="status">
          <span>מעלה: {busy.name}</span>
          <span className="bar"><i style={{ width: `${Math.round(busy.p * 100)}%` }} /></span>
          <span className="num">{Math.round(busy.p * 100)}%</span>
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      {!readOnly && (
        <>
          <input ref={input} type="file" multiple hidden onChange={(e) => void add(e.target.files)} aria-label="בחירת קובץ להעלאה" />
          <button type="button" className="press add" disabled={!!busy} onClick={() => input.current?.click()}><Icon name="upload" size={15} />קובץ: מסמך, סרטון, תמונה, מצגת</button>
        </>
      )}
    </div>
  );
}

/** תצוגת קובץ בתוך המסך. מה שהדפדפן לא יודע להציג, יורד. */
export function FileView({ file }: { file: FileRef }) {
  const url = fileUrl(file);
  const k = kindOf(file);
  if (k === 'image') return <img className="view-media" src={url} alt={file.name} />;
  if (k === 'video') return <video className="view-media" src={url} controls playsInline />;
  if (k === 'audio') return <audio className="view-audio" src={url} controls />;
  if (k === 'pdf') return <iframe className="view-frame" src={url} title={file.name} />;
  if (k === 'office') return <iframe className="view-frame" src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}`} title={file.name} />;
  return <a className="press btn primary" href={url} download={file.name}><Icon name="download" size={16} />הורדה</a>;
}

export function FileDialog({ file, onClose }: { file: FileRef; onClose: () => void }) {
  return (
    <div className="veil" onClick={onClose}>
      <section className="dialog viewer" role="dialog" aria-label={file.name} onClick={(e) => e.stopPropagation()}>
        <header className="dialog-head">
          <h2 className="h3">{file.name}</h2>
          <span className="tools">
            <a className="press icon-btn" href={fileUrl(file)} target="_blank" rel="noopener noreferrer" title="פתיחה בלשונית" aria-label="פתיחה בלשונית"><Icon name="open" /></a>
            <IconButton icon="close" label="סגירה" onClick={onClose} />
          </span>
        </header>
        <div className="view-body"><FileView file={file} /></div>
      </section>
    </div>
  );
}
