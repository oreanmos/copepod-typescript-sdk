import type { CopepodCore } from './client.js';
import { CopepodError } from './errors.js';
import { seg } from './path.js';
import { readSse } from './sse.js';
import { validateId } from './validate.js';
import type { RealtimeSubscriptionOptions, RecordEvent } from '../models/index.js';

/** A live record subscription: iterate it with `for await`, stop it with `close()` or the signal. */
export interface RecordSubscription extends AsyncIterable<RecordEvent> {
  /** Stop the stream and release the connection. */
  close(): void;
}

/**
 * Open the realtime stream of an app (or of one Space). Tokens travel only in
 * the `Authorization` header, never in the URL. Only `record` events are
 * yielded: ready frames and future control events stay transparent.
 *
 * @internal Use `client.realtime` or `client.spaceRecords.subscribeSpace`.
 */
export async function subscribeScoped(
  c: CopepodCore,
  orgId: string,
  appId: string,
  spaceId: string | null,
  options: Partial<RealtimeSubscriptionOptions> = {},
  signal?: AbortSignal,
): Promise<RecordSubscription> {
  if (spaceId !== null) validateId('space_id', spaceId);
  const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/realtime`;
  const collections = (options.collections ?? []).join(',');
  const actions = (options.actions ?? []).join(',');
  const lastEventId = options.last_event_id;
  if (lastEventId != null && !(Number.isSafeInteger(lastEventId) && lastEventId >= 0)) {
    throw CopepodError.invalidArgument('last_event_id must be a non-negative integer');
  }
  const controller = new AbortController();
  const onAbort = () => controller.abort(signal?.reason);
  if (signal?.aborted) onAbort();
  else signal?.addEventListener('abort', onAbort, { once: true });

  const response = await c.send({
    method: 'GET',
    path,
    query: [
      ['space_id', spaceId],
      ['collections', collections || null],
      ['actions', actions || null],
    ],
    headers: { Accept: 'text/event-stream', ...(lastEventId != null ? { 'Last-Event-ID': String(lastEventId) } : {}) },
    signal: controller.signal,
    stream: true,
  });
  if (!response.body) throw new CopepodError({ kind: 'sse', message: 'the realtime answer has no body' });
  const body = response.body;

  async function* events(): AsyncGenerator<RecordEvent> {
    try {
      for await (const ev of readSse(body, controller.signal)) {
        if (ev.event !== 'record') continue;
        try {
          yield JSON.parse(ev.data) as RecordEvent;
        } catch (e) {
          throw new CopepodError({ kind: 'decode', message: `invalid record event: ${(e as Error).message}`, cause: e });
        }
      }
    } finally {
      signal?.removeEventListener('abort', onAbort);
      controller.abort();
    }
  }

  const iterator = events();
  return {
    [Symbol.asyncIterator]: () => iterator,
    close: () => {
      controller.abort();
      void iterator.return(undefined).catch(() => undefined);
    },
  };
}
