# Copepod TypeScript SDK

A typed client for the Copepod API that runs anywhere `fetch` does: browsers,
Node 18+, Deno, Bun and edge runtimes. The library has no runtime
dependencies (the `copepod` command uses `yaml`, which browser bundles never
include), is tree-shakeable (`sideEffects: false`), and covers the same API as the Rust SDK
(`copepod-rust-sdk`) and the Dart SDK (`copepod-dart-sdk`). See
[Parity](#parity) for how that is checked.

It was written with static and JAMstack sites in mind, Analog.js in
particular: build-time data loading, server routes, and pages in the browser.

```sh
npm install @oreanmos/copepod-sdk
```

## Two ways to sign in

| Where the code runs | Credential | How |
| --- | --- | --- |
| Build time, server routes, edge functions | API key (server secret) | `new CopepodClient({ baseUrl, apiKey })` |
| The browser | An app user's own session | `client.auth.loginWithPassword(...)`, magic links, `register(...)` |

The client never sends a bearer token and an API key on the same request.
**An API key is refused in a browser**: the constructor throws unless you pass
`dangerouslyAllowBrowser: true`. Keep keys in server-only environment
variables and call Copepod from a server route instead. Tokens are always sent
as headers, never in URLs (realtime and AI streams use `fetch` streaming, not
`EventSource`).

## Browser: app users

```ts
import { CopepodClient, WebStorageTokenStore, Filter } from '@oreanmos/copepod-sdk';

export const copepod = new CopepodClient({
  baseUrl: 'https://copepod.example.com',
  orgId: 'my-org',
  appId: 'my-app',
  // keep the session across reloads; omit for memory only
  tokenStore: new WebStorageTokenStore(localStorage),
});

await copepod.auth.loginWithPassword('ada@example.com', 'correct horse');
// or: await copepod.auth.requestMagicLink(email, { linkBase: 'https://site.example/auth' })
//     then on the link's page: await copepod.auth.verifyMagicLink(token)

const notes = copepod.collection('notes');
await notes.create({ title: 'Hello' });
const page = await notes.list({ filter: Filter.eq('done', false), sort: ['-created'] });
for await (const n of notes.listAll({ perPage: 200 })) console.log(n.title);
```

The session refreshes itself: shortly before the token expires, and once on a
401 (a single refresh shared by concurrent requests). A refused refresh ends
the session; `onSessionChange` tells you when that happens.

`loginWithPassword` throws an `auth` error with code `mfa_required` when the
account has a second factor: pass `error.mfaToken` and the user's code to
`copepod.auth.verifyMfa(...)`.

## Analog.js

### Build-time and server-side page data

Data loaded in a page's `.server.ts` `load` runs on the server (and at build
time for prerendered routes), so it can use an API key:

```ts
// src/app/pages/blog/index.server.ts
import type { PageServerLoad } from '@analogjs/router';
import { CopepodClient, Filter } from '@oreanmos/copepod-sdk';

const copepod = new CopepodClient({
  baseUrl: process.env['COPEPOD_URL']!,
  apiKey: process.env['COPEPOD_API_KEY']!, // server-only env var
  orgId: 'my-org',
  appId: 'my-app',
});

export const load = async ({}: PageServerLoad) => {
  const posts = await copepod.collection('posts').list({ filter: Filter.eq('published', true), sort: ['-created'] });
  return { posts: posts.items };
};
```

### Server routes

```ts
// src/server/routes/api/v1/subscribe.post.ts
import { defineEventHandler, readBody } from 'h3';
import { CopepodClient } from '@oreanmos/copepod-sdk';

const copepod = new CopepodClient({ baseUrl: process.env['COPEPOD_URL']!, apiKey: process.env['COPEPOD_API_KEY']! });

export default defineEventHandler(async (event) => {
  const { email } = await readBody<{ email: string }>(event);
  return copepod.audience.createLead('my-org', 'my-app', {
    list_key: 'newsletter',
    email,
    consent_text: 'Send me the monthly newsletter.',
  });
});
```

Analog's own docs are the reference for file locations, the API prefix and
`load` typing; they have changed between versions.

## Content on a website

Describe the content types next to the pages that use them.
`@oreanmos/copepod-sdk/content` is safe in a browser bundle: it holds no client
and no key.

```ts
import { defineContentType, image, markdown, slug, text } from '@oreanmos/copepod-sdk/content';

export const project = defineContentType('projects', {
  label: 'Projects',
  path: '/work/{slug}',
  fields: {
    name: text({ required: true, max: 80 }),
    slug: slug({ from: 'name' }),
    summary: text({ max: 200 }),
    body: markdown(),
    cover: image({ minWidth: 1200 }),
  },
});
```

Read and write with `contentSite`. The website's key belongs **on the server
only**; give it the scopes `content:read` and `content:preview`, and nothing
that writes.

```ts
// server only
import { CopepodClient } from '@oreanmos/copepod-sdk';
import { contentSite } from '@oreanmos/copepod-sdk/content';

const copepod = new CopepodClient({ baseUrl: process.env['COPEPOD_URL']!, apiKey: process.env['COPEPOD_API_KEY']! });
const content = contentSite(copepod.app('my-org', 'my-app').content());

const page = await content.delivery(project).list({ sort: '-published_at', perPage: 12 });
page.items[0]?.data.name; // string
page.items[0]?.data.summary; // string | null
const one = await content.delivery(project).get('new-racks', { previewToken });
const cover = one.data.cover && copepod.contentDelivery.contentMediaUrl(one.data.cover.url);
```

A field is `T | null` unless it says `required: true`. Two cases can still leave a
required value out: an entry published before the field became required, and
the draft a preview token shows. A related entry that is not live reads as
`null`.

`content.entries(type)` creates drafts, saves, publishes and unpublishes them
(with a key that has `content:write` and `content:publish`, or a dashboard
session), and `content.types.push([project], { dryRun: true })` lists what a
change of the types would do. A push applies nothing when any change would empty
stored values, unless `allowDestructive` is set.

### The `copepod` command

The SDK ships a small command that sends the types described in your website to
the server, and writes the server's types back as code. Add two scripts to the
website, with `tsx` as a dev dependency:

```json
{
  "scripts": {
    "content:push": "tsx --env-file=.env ./node_modules/@oreanmos/copepod-sdk/dist/cli/main.js content push --types ./src/content/index.ts",
    "content:pull": "tsx --env-file=.env ./node_modules/@oreanmos/copepod-sdk/dist/cli/main.js content pull --out ./src/content/pulled.ts"
  }
}
```

Run it through your own `tsx`, never through `npx copepod`: `npx` may fetch a
different package of the same name, and plain Node cannot load a `.ts` types
file. `--env-file` needs Node 20.6 or newer.

`.env` (keep it out of git) holds `COPEPOD_URL`, `COPEPOD_ORG_ID`,
`COPEPOD_APP_ID` and `COPEPOD_CONTENT_KEY`: a key with the scopes
`content:manage content:write`. `COPEPOD_URL` must be an `https://` address;
`http://` is accepted for `localhost`, `127.0.0.1` and `[::1]` only, so the key
never crosses a network in the clear. There is no flag for the key. In CI it belongs in
the secrets of the job that pushes, never in the website's build.

`content:push` first runs a dry run and prints every change. `--dry-run` stops
there. A change that would empty stored values (a removed field, a field with a
new kind) is refused, and nothing at all is applied, unless you pass
`--allow-destructive`. A pushed type is managed by code: the dashboard shows it
read-only.

`content:pull` writes the server's types as `defineContentType` code
(`--type <name>` for some of them, `--force` to overwrite a file). It changes
nothing on the server.

Exit codes: 0 done, 1 refused or failed, 2 usage error.

#### Importing Markdown

Moving a blog from Netlify CMS, Jekyll or Hugo? Add one more script:

```json
{
  "scripts": {
    "content:import": "tsx --env-file=.env ./node_modules/@oreanmos/copepod-sdk/dist/cli/main.js content import"
  }
}
```

```sh
npm run content:import -- ./old-posts --type blog
```

Every `*.md` and `*.markdown` file in the folder becomes a **draft** entry. The
key needs `content:write`, and `content:publish` for `--publish`.

| Front matter | Becomes |
|---|---|
| a key with the name of a field | that field, converted by its kind |
| `slug` | the slug field; without it, the file name minus a leading `YYYY-MM-DD-` (`index.md` takes its folder's name) |
| `draft: true` (or `yes`, in any case) | the file is never published; a `draft` that is neither true nor false is kept as a draft, with a warning |
| any other key (`date`, `tags`, `layout`, ...) | a warning; the value is dropped |

The body goes to the type's first Markdown field, or to `--body-field <field>`.
A value that cannot be converted is a warning and the field stays empty. Times
without a zone are read as UTC. A relation takes the other entry's slug or id.

Pictures and PDFs named by a relative path, in an image or file field or in a
Markdown link or image, are uploaded and the link becomes `media:<id>`. The
types are JPEG, PNG, WebP, GIF, AVIF and PDF, at most 25 MB; SVG is never
uploaded, and nothing outside the folder is read. Web addresses, paths that
start with `/`, links in code and HTML tags are left as they are.

- A file whose slug already has an entry is skipped. `--update` saves it as a
  new draft instead, keeping the fields the file does not name; what visitors see
  does not change until it is published.
- `--publish` publishes what was created or updated. When that fails the draft
  stays; run again with `--update --publish`.
- `--dry-run` prints what would happen and changes nothing. It reads the type
  and the existing entries; with `--types <file>` it sends nothing at all and
  so cannot tell which files exist.
- `--state <file>` (default `.copepod-import.json`) remembers which pictures
  were uploaded, so a second run does not upload them again. Keep it next to the
  folder you import. It holds no secrets.

## The whole API

`CopepodClient` has one property per API area (`records`, `apps`, `billing`,
`products`, `deployments`, `ai`, `trust`, `audience`, ... 76 in all), with the
same methods as the Rust SDK in camelCase and with explicit ids:

```ts
const app = await client.apps.getApp('my-org', 'my-app');
await client.products.purchaseProduct('my-org', 'my-app', 'users', 'pro', crypto.randomUUID(), { redirect_url: 'https://site.example/thanks' });
```

Scoped helpers fill in the ids:

```ts
const app = client.app('my-org', 'my-app');
const recent = await app.records('posts').query().filter('published = true').sort('-created').perPage(10).list();
const events = await client.records.subscribeWithOptions('my-org', 'my-app', { collections: ['posts'], actions: ['create'] });
for await (const e of events) console.log(e.action, e.record);
```

In server mode, `client.forUser(id)` sends `X-User-Id` for user-sharded
collections, and `client.withDefaults({ orgId, appId, authCollection })`
returns a view with other defaults; both share the transport.

Content management has four of those areas: `content` (types, drafts and
settings), `contentVersions` (publishing, schedules and history),
`contentMedia` (the media library) and `contentDelivery` (published content and
preview links). `client.app(org, app).content()` has all of them without the
ids. A dashboard session is sent alone; otherwise the API key is sent, and only
delivery works with neither. An app-user sign-in is never sent on content calls.
Media URLs come back as paths; `contentMediaUrl` and `absoluteContentMedia` put
the base URL in front of them.

Writers and publishers have their own area, `contentMembers`. An admin (a
dashboard session, or a key with `content:manage`) lists the people of an app
with `listContentMembers`, adds one with `inviteContentMember` (a `writer` or a
`publisher`; the invitation goes by email and works for 7 days), changes a role
with `setContentMemberRole`, and takes access away with `removeContentMember`
or, for an invitation not accepted yet, `revokeContentInvite`. The invited
person signs in to the dashboard and calls `acceptContentInvite(token)`;
`myContentApps()` lists the apps they write for. Those two calls need a
dashboard session and never send a key or an app-user sign-in. A writer sends a
draft in with `submitContentEntry(org, app, entryId, rev, note)`; a publisher
publishes it, or returns it with `sendBackContentEntry`. The entry's `review`
holds the state, the note and who wrote it.

```ts
const people = copepod.contentMembers;
await people.inviteContentMember('my-org', 'my-app', 'wilma@example.com', 'writer');
const { items, invites } = await people.listContentMembers('my-org', 'my-app');
const waiting = await people.submitContentEntry('my-org', 'my-app', entry.id, entry.rev, 'Ready for you');
console.log(waiting.review?.state); // "submitted"
```

For the smallest browser bundle, skip `CopepodClient` and pair the core with
just the API classes you need:

```ts
import { CopepodCore, RecordsApi } from '@oreanmos/copepod-sdk';
const records = new RecordsApi(new CopepodCore({ baseUrl, token }));
```

(About 8 KB gzipped, against about 30 KB for the full client; `npm run bundle-check`.)

## Errors

Every failure is a `CopepodError` with a `kind` (`api`, `network`, `auth`,
`invalid_argument`, `decode`, `sse`, `io`, `state`), and for `api` the HTTP `status`, the
server's `code`, `message` and `details`. Getters cover the server's codes:
`isNotFound`, `isRateLimited` (with `retryAfterMs`), `isRevisionConflict`,
`isOwnerMismatch`, `isMfaRequired`, `isRaftLeaderUnavailable`, and so on.
Every content code has one too (`isContentNotFound`, `isContentSlugTaken`, ...,
and for writers `isContentMemberExists`, `isContentNotInReview`,
`isContentNeedsReview`, `isContentInviteInvalid`, `isContentInviteWrongAccount`),
and `contentProblems`, `contentRevisionConflict` and `contentTypeChanges` read
what those errors carry.
Ids and other path segments are validated before any request, so a bad id
cannot change the route.

GET requests and POSTs that carry an idempotency key are retried on no answer,
429 and 5xx (three attempts, exponential backoff with jitter, honouring
`Retry-After`). Configure with `retry` and `timeoutMs`. Credentials never follow
a redirect to another origin.

## Testing

`@oreanmos/copepod-sdk/testing` is an in-process Copepod for tests and local
development, ported from the Dart SDK's `FakeCopepod`: records with the server's
filter language, collection rules, owner fields, revisions, user shards, API-key
scopes, app-user sign-in (password, magic link, refresh rotation), and content
types, drafts, publishing now, media uploads and delivery (`server.content`).

```ts
import { FakeCopepod } from '@oreanmos/copepod-sdk/testing';

const server = new FakeCopepod();
server.addCollection({ name: 'users', type: 'auth' });
server.addCollection({ name: 'notes', schema: [{ name: 'title', type: 'text' }], rules: { list: '', view: '', create: '' } });
const client = new CopepodClient({ baseUrl: 'http://copepod.test', orgId: 'org1', appId: 'app1', fetch: server.fetch });
```

## Parity

Most of `src/models` and `src/api` is generated from the Rust SDK
(`npm run generate`, with hand-written overrides in `scripts/port-rust/manual`).
`npm run parity` then checks:

- every public Rust method and every public Dart API method has a TypeScript
  counterpart (renamed ones are listed and verified in `scripts/parity.mjs`);
- every SDK method, called against a recording transport, hits a route in the
  server's surface OpenAPI.

Where the Rust SDK calls a route the server does not serve, this SDK follows
the server (as the Dart SDK does): app users under `app-users`, the action
matrix under `action-matrix`, `DELETE logs/cleanup?days=`, `PATCH settings`,
and MFA enrolment through `mfa/enroll` and `mfa/confirm-enroll`.

## Development

```sh
npm install
npm run check   # typecheck, tests, build, bundle check, parity report
```

`npm run generate` and `npm run parity` expect `copepod-rust-sdk`,
`copepod-dart-sdk` and a Copepod server checkout next to this folder (paths can
be passed as flags).

## License

MIT
