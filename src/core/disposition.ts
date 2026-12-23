import { CopepodError } from './errors.js';

/**
 * `Content-Disposition` naming an uploaded file. A header reliably carries only plain ASCII, so any
 * other name also goes as `filename*` (RFC 8187), which the server prefers.
 */
export function attachmentDisposition(filename: string): string {
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(filename)) {
    throw CopepodError.invalidArgument('filename must not contain control characters');
  }
  // By code point (`u`), so one emoji becomes one `_`.
  const plain = filename.replace(/[^\x20-\x7e]|["\\]/gu, '_');
  if (plain === filename) return `attachment; filename="${filename}"`;
  let encoded: string;
  try {
    encoded = encodeURIComponent(filename);
  } catch {
    throw CopepodError.invalidArgument('filename is not valid Unicode text');
  }
  encoded = encoded.replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return `attachment; filename="${plain}"; filename*=UTF-8''${encoded}`;
}
