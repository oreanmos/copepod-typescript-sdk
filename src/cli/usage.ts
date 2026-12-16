// Usage text and the error that ends a command with exit code 2.

export const USAGE = `Usage:
  copepod content push --types <file> [--dry-run] [--allow-destructive]
  copepod content pull --out <file> [--type <name>]... [--force]

push  shows what the types described in <file> would change on the server, and
      applies it when nothing would lose data (or with --allow-destructive).
pull  writes the server's content types as defineContentType code.

Environment: COPEPOD_URL, COPEPOD_ORG_ID, COPEPOD_APP_ID, COPEPOD_CONTENT_KEY.`;

/** Something about the command line or the environment is wrong. */
export class UsageError extends Error {
  /** `showUsage`: the command line itself is wrong, so the usage text helps. */
  constructor(
    message: string,
    readonly showUsage = false,
  ) {
    super(message);
  }
}
