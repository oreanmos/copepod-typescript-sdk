// The parts of Node the `copepod` command and its tests use, declared here so
// that the package needs no Node types.
declare module 'node:util' {
  export function parseArgs(config: {
    args: readonly string[];
    options: Record<string, { type: 'string' | 'boolean'; multiple?: boolean; short?: string }>;
    strict?: boolean;
    allowPositionals?: boolean;
  }): { values: Record<string, string | boolean | string[] | undefined>; positionals: string[] };
  export function inspect(value: unknown, options?: { depth?: number | null; showHidden?: boolean }): string;
}

declare module 'node:fs/promises' {
  export function readFile(path: string, encoding: 'utf8'): Promise<string>;
  export function readFile(path: string): Promise<Uint8Array<ArrayBuffer>>;
  export function writeFile(path: string, data: string | Uint8Array, options?: { flag?: string; mode?: number }): Promise<void>;
  export function unlink(path: string): Promise<void>;
  export function symlink(target: string, path: string): Promise<void>;
  export function mkdir(path: string, options: { recursive: true }): Promise<string | undefined>;
  export function mkdtemp(prefix: string): Promise<string>;
  export function rm(path: string, options?: { recursive?: boolean; force?: boolean }): Promise<void>;
  export function rename(from: string, to: string): Promise<void>;
  export function realpath(path: string): Promise<string>;
  export function stat(path: string): Promise<{ size: number; isFile(): boolean; isDirectory(): boolean }>;
  export function readdir(path: string): Promise<string[]>;
  export function readdir(path: string, options: { withFileTypes: true }): Promise<{ name: string; isFile(): boolean; isDirectory(): boolean }[]>;
}

declare module 'node:path' {
  interface Path {
    sep: string;
    resolve(...parts: string[]): string;
    join(...parts: string[]): string;
    relative(from: string, to: string): string;
    dirname(path: string): string;
    basename(path: string, suffix?: string): string;
    extname(path: string): string;
    isAbsolute(path: string): boolean;
  }
  const path: Path;
  export default path;
}

declare module 'node:url' {
  export function pathToFileURL(path: string): URL;
}

declare module 'node:os' {
  const os: { tmpdir(): string };
  export default os;
}

declare module 'node:crypto' {
  export function randomBytes(size: number): { toString(encoding: 'hex'): string };
  export function createHash(algorithm: 'sha256'): { update(data: string | Uint8Array): ReturnType<typeof createHash>; digest(encoding: 'hex'): string };
}
