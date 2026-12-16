// A push report as lines of text.
import type { ContentTypeChange } from '../models/content.js';
import type { PushReport } from '../content/push.js';

const LOSES = ['remove_field', 'change_field_kind'];
const MARK = '  ← destructive: loses data';

/** One line per change of one type. */
export function changeLines(name: string, changes: readonly ContentTypeChange[], destructive: boolean): string[] {
  if (!changes.length) return [`${name}: no changes`];
  // Without a lost field, a destructive report is about a setting (the kind).
  const lost = changes.some((c) => LOSES.includes(c.kind)) ? LOSES : ['change_setting'];
  return changes.map((c) => {
    const field = c.field ? ` "${c.field}"` : '';
    const mark = destructive && lost.includes(c.kind) ? MARK : '';
    return `${name}: ${c.kind.replace(/_/g, ' ')}${field} - ${c.detail}${mark}`;
  });
}

export function reportLines(report: PushReport): string[] {
  return report.types.flatMap((t) => changeLines(t.name, t.changes, t.destructive));
}
