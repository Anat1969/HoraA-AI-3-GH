// סל המחזור: שום דבר לא נמחק לצמיתות. כל שיעור וחלק ניתן לשחזור.
import { useEffect } from 'react';
import { actions, type Item } from '../store';
import { Icon, IconButton } from '../ui';

export function Trash({ items, deleted, onClose }: { items: Record<string, Item>; deleted: Item[]; onClose: () => void }) {
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [onClose]);

  return (
    <div className="veil" onClick={onClose}>
      <section className="dialog" role="dialog" aria-label="סל המחזור" onClick={(e) => e.stopPropagation()}>
        <header className="dialog-head">
          <h2 className="h2">סל המחזור</h2>
          <IconButton icon="close" label="סגירה" onClick={onClose} />
        </header>
        {deleted.length === 0 ? <p className="hint">הסל ריק.</p> : (
          <ul className="rows scroll-in">
            {deleted.map((d) => {
              const parent = d.parent_id ? items[d.parent_id] : undefined;
              return (
                <li key={d.id} className="row">
                  <span className="label">{d.kind === 'lesson' ? 'שיעור' : 'חלק'}</span>
                  <span className="row-t">{d.data.title || 'בלי שם'}{parent?.data.title ? `, מתוך ${parent.data.title}` : ''}</span>
                  <button type="button" className="press btn" onClick={() => { actions.remove(d.id, false); if (parent?.deleted_at) actions.remove(parent.id, false); }}><Icon name="restore" size={16} />שחזור</button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
