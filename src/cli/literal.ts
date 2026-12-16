// Values as TypeScript source, on one line.

const IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

export const key = (name: string): string => (IDENTIFIER.test(name) ? name : JSON.stringify(name));

export function literal(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(literal).join(', ')}]`;
  if (typeof value !== 'object' || value === null) return JSON.stringify(value);
  const members = Object.entries(value).map(([k, v]) => `${key(k)}: ${literal(v)}`);
  return members.length ? `{ ${members.join(', ')} }` : '{}';
}
