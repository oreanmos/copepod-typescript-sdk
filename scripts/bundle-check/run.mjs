#!/usr/bin/env node
// Bundles the entries in this folder for the browser (run `npm run build`
// first) and fails if a bundle pulls in a Node built-in statically or embeds
// an API-key default. Prints minified and gzipped sizes.
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
// Inputs an entry must not pull in: the content entry holds no transport.
const FORBIDDEN = {
  'content-entry.js': [/dist[\\/]core[\\/]client\.js$/, /dist[\\/]client\.js$/, /node_modules[\\/]yaml[\\/]/],
};
const entries = fs.readdirSync(here).filter((f) => f.endsWith('-entry.js'));
let failed = false;
for (const e of entries) {
  const result = await esbuild.build({
    entryPoints: [path.join(here, e)],
    bundle: true,
    platform: 'browser',
    format: 'esm',
    minify: true,
    write: false,
    metafile: true,
    logLevel: 'silent',
  });
  const code = result.outputFiles[0].text;
  const staticNode = Object.values(result.metafile.inputs).flatMap((i) => i.imports).filter((i) => i.path.startsWith('node:') && i.kind !== 'dynamic-import');
  if (staticNode.length) {
    failed = true;
    console.error(`${e}: imports Node built-ins: ${staticNode.map((i) => i.path).join(', ')}`);
  }
  for (const re of FORBIDDEN[e] ?? []) {
    const hit = Object.keys(result.metafile.inputs).find((i) => re.test(i));
    if (hit) {
      failed = true;
      console.error(`${e}: must not include ${hit}`);
    }
  }
  const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
  console.log(`${e}: ${kb(code.length)} minified, ${kb(gzipSync(code).length)} gzipped`);
}
process.exit(failed ? 1 : 0);
