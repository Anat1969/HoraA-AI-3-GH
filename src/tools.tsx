// "כלים לאדריכל" ברשימות: שורה עם שאר החלקים, רק כשיש כלים, ומתחתיה שמות הכלים.
import type { Item } from './store';
import { fileUrl } from './files';
import { go } from './route';
import { Icon, Marks, TOOLS, linkParts, shortUrl } from './ui';

/** שמות הכלים של נושא: קישורים תקינים וקבצים, לפי הסדר שבו נכתבו. */
export function toolNames(lesson: Item) {
  const links = (lesson.data.links || []).map((l) => ({ id: l.id, ...linkParts(l) })).filter((l) => l.href)
    .map((l) => ({ id: l.id, name: l.name || shortUrl(l.href), href: l.href }));
  const files = (lesson.data.files || []).map((f) => ({ id: f.id, name: f.name, href: fileUrl(f) }));
  return [...links, ...files];
}

export const hasTools = (lesson: Item) =>
  toolNames(lesson).length > 0 || !!lesson.data.idea?.trim() || (lesson.data.tips || []).some((t) => t.text.trim());

export function ToolsItem({ lesson, pressed }: { lesson: Item; pressed?: boolean }) {
  if (!hasTools(lesson)) return null;
  return (
    <li className="tools-li">
      <button type="button" className="row press tools-row" aria-pressed={pressed} onClick={() => go({ view: 'work', lesson: lesson.id, part: TOOLS.key })}>
        <Icon name={TOOLS.icon} size={16} />
        <span className="row-t">{TOOLS.title}</span>
        <Marks part={lesson} />
      </button>
      <Names item={lesson} />
    </li>
  );
}

/** שמות האפליקציות והקבצים של חלק או של הכלים, כקישורים. */
export function Names({ item }: { item: Item }) {
  const names = toolNames(item);
  if (!names.length) return null;
  return (
    <ul className="tool-names">
      {names.map((t) => <li key={t.id}><a href={t.href} target="_blank" rel="noopener noreferrer" title={`פתיחה: ${t.name}`}>{t.name}</a></li>)}
    </ul>
  );
}
