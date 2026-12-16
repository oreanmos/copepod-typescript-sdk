// Addresses by the rules of reference §4: a-z, 0-9 and single dashes, at most 96.

const LETTERS: Record<string, string> = { æ: 'ae', ø: 'o', å: 'a', ß: 'ss', œ: 'oe', đ: 'd', ð: 'd', ł: 'l', þ: 'th' };

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[æøåßœđðłþ]/g, (c) => LETTERS[c]!)
    .normalize('NFKD')
    .replace(/[̀-ͯ'’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, 96)
    .replace(/-+$/, '');
}
