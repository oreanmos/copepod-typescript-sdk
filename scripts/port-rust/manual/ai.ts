// @imports
import { readSse } from '../core/sse.js';
import { isJsonObject } from '../core/json.js';
// @top
function validateBody(body: JsonValue): void {
  if (!isJsonObject(body)) throw CopepodError.invalidArgument('AI request body must be a JSON object');
  const model = body.model;
  if (model === undefined || model === null) return;
  if (typeof model !== 'string') throw CopepodError.invalidArgument('AI request `model` must be a string');
  if (model === '') throw CopepodError.invalidArgument('AI request `model` must not be empty');
}

function rejectStreamFlag(body: JsonValue): void {
  if (isJsonObject(body) && body.stream === true) throw CopepodError.invalidArgument('`stream: true` needs aiChatStream');
}

function validateAiIdempotencyKey(key: string | null | undefined): void {
  if (key != null && !/^[A-Za-z0-9_.:-]{1,160}$/.test(key)) {
    throw CopepodError.invalidArgument("Idempotency-Key must be 1 to 160 characters of letters, digits, '_', '.', ':' or '-'");
  }
}

function validateFileId(fileId: string): void {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(fileId)) {
    throw CopepodError.invalidArgument("file_id must be 1 to 128 characters of letters, digits, '_' or '-'");
  }
}

function userPrefix(orgId: string, appId: string, collection: string): string {
  return `${base(orgId, appId)}/auth/${seg('collection', collection)}/me/ai/v1`;
}

function toBlob(data: Blob | ArrayBuffer | Uint8Array<ArrayBuffer>): Blob {
  return data instanceof Blob ? data : new Blob([data]);
}

async function aiResponse<T>(res: Response): Promise<AiResponse<T>> {
  const h = (n: string) => res.headers.get(n);
  const num = (v: string | null) => (v === null || v.trim() === '' || Number.isNaN(Number(v)) ? null : Number(v));
  const text = await res.text();
  let body: T;
  try {
    body = JSON.parse(text) as T;
  } catch (e) {
    throw new CopepodError({ kind: 'decode', message: `invalid AI answer: ${(e as Error).message}`, cause: e });
  }
  return {
    body,
    request_id: h('x-copepod-request-id'),
    charged_credits: num(h('x-copepod-credits-charged')),
    remaining_credits: num(h('x-copepod-credits-remaining')),
    estimated: h('x-copepod-usage-estimated') === 'true',
  };
}

function streamError(value: JsonObject): CopepodError {
  const error = value.error;
  const obj = isJsonObject(error) ? error : null;
  const code = obj && typeof obj.code === 'string' ? obj.code : null;
  const message = obj && typeof obj.message === 'string' ? obj.message : typeof error === 'string' ? error : 'AI stream failed';
  const status = code === 'ai_provider_unavailable' ? 503 : code === 'ai_provider_rate_limited' || code === 'ai_rate_limited' ? 429 : 502;
  return new CopepodError({ kind: 'api', status, code, message, body: value });
}
// @method getAiModels
  async getAiModels(orgId: string, appId: string, collection: string): Promise<AiModelsResponse> {
    validateId('org_id', orgId);
    validateId('app_id', appId);
    validateId('collection', collection);
    try {
      const list = await this.c.get<AiModelList>(`${base(orgId, appId)}/auth/${seg('collection', collection)}/me/ai/models`);
      return { kind: 'available', list };
    } catch (e) {
      // An old node has no route: an empty or non-JSON 404. A Copepod JSON error body is a real error.
      if (e instanceof CopepodError && e.kind === 'api' && e.status === 404) {
        const b = e.body;
        if (!(isJsonObject(b) && ('message' in b || 'code' in b))) return { kind: 'unavailable' };
      }
      throw e;
    }
  }
// @method aiRealtimeUrl
  /** The WebSocket URL of realtime transcription (`wss://…?model=`). Authenticate the socket yourself. */
  aiRealtimeUrl(orgId: string, appId: string, collection: string, model: string): string {
    if (model.trim() === '') throw CopepodError.invalidArgument('model must not be empty');
    const url = new URL(this.c.url(`${userPrefix(orgId, appId, collection)}/audio/transcriptions/realtime`));
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    url.searchParams.append('model', model);
    return url.href;
  }
// @method aiChat
  async aiChat(orgId: string, appId: string, collection: string, body: JsonValue, idempotencyKey?: string | null): Promise<AiResponse<JsonValue>> {
    validateBody(body);
    rejectStreamFlag(body);
    return aiResponse(await this.aiPostJson(orgId, appId, collection, '/chat/completions', body, idempotencyKey));
  }
// @method aiChatStream
  /** Stream a chat completion: yields each provider chunk until `[DONE]`; a cut-off stream throws. */
  async aiChatStream(orgId: string, appId: string, collection: string, body: JsonValue, idempotencyKey?: string | null, signal?: AbortSignal): Promise<AsyncGenerator<JsonValue>> {
    validateBody(body);
    const res = await this.aiPostJson(orgId, appId, collection, '/chat/completions', { ...(body as JsonObject), stream: true }, idempotencyKey, true, signal);
    if (!res.body) throw new CopepodError({ kind: 'sse', message: 'the AI stream has no body' });
    const stream = res.body;
    return (async function* () {
      for await (const ev of readSse(stream, signal)) {
        const data = ev.data.trim();
        if (data === '[DONE]') return;
        if (data === '') continue;
        let value: JsonValue;
        try {
          value = JSON.parse(data) as JsonValue;
        } catch (e) {
          throw new CopepodError({ kind: 'decode', message: `invalid AI stream chunk: ${(e as Error).message}`, cause: e });
        }
        if (isJsonObject(value) && value.error !== undefined) throw streamError(value);
        yield value;
      }
      throw new CopepodError({ kind: 'sse', message: 'stream ended before [DONE]' });
    })();
  }
// @method aiEmbeddings
  async aiEmbeddings(orgId: string, appId: string, collection: string, body: JsonValue, idempotencyKey?: string | null): Promise<AiResponse<JsonValue>> {
    return aiResponse(await this.aiPostJson(orgId, appId, collection, '/embeddings', body, idempotencyKey));
  }
// @method aiOcr
  async aiOcr(orgId: string, appId: string, collection: string, body: JsonValue, idempotencyKey?: string | null): Promise<AiResponse<JsonValue>> {
    return aiResponse(await this.aiPostJson(orgId, appId, collection, '/ocr', body, idempotencyKey));
  }
// @method aiUploadFile
  async aiUploadFile(orgId: string, appId: string, collection: string, bytes: Blob | ArrayBuffer | Uint8Array<ArrayBuffer>, filename: string, idempotencyKey?: string | null): Promise<JsonValue> {
    validateAiIdempotencyKey(idempotencyKey);
    if (filename.trim() === '') throw CopepodError.invalidArgument('filename must not be empty');
    const form = new FormData();
    form.append('purpose', 'ocr');
    form.append('file', toBlob(bytes), filename);
    return this.c.json({
      method: 'POST',
      path: `${userPrefix(orgId, appId, collection)}/files`,
      body: form,
      headers: idempotencyKey != null ? { 'Idempotency-Key': idempotencyKey } : undefined,
      idempotent: idempotencyKey != null,
    });
  }
// @method aiFileUrl
  async aiFileUrl(orgId: string, appId: string, collection: string, fileId: string, expiryHours: number): Promise<JsonValue> {
    validateFileId(fileId);
    if (!(Number.isInteger(expiryHours) && expiryHours >= 1 && expiryHours <= 24)) throw CopepodError.invalidArgument('expiry_hours must be between 1 and 24');
    return this.c.json({ method: 'GET', path: `${userPrefix(orgId, appId, collection)}/files/${seg('file_id', fileId)}/url`, query: [['expiry', expiryHours]] });
  }
// @method aiDeleteFile
  async aiDeleteFile(orgId: string, appId: string, collection: string, fileId: string): Promise<void> {
    validateFileId(fileId);
    return this.c.delete(`${userPrefix(orgId, appId, collection)}/files/${seg('file_id', fileId)}`);
  }
// @method aiTranscribe
  async aiTranscribe(orgId: string, appId: string, collection: string, request: AiTranscriptionRequest, idempotencyKey?: string | null): Promise<AiResponse<JsonValue>> {
    validateAiIdempotencyKey(idempotencyKey);
    if (request.model.trim() === '') throw CopepodError.invalidArgument('model must not be empty');
    if (request.filename.trim() === '') throw CopepodError.invalidArgument('filename must not be empty');
    const fields = request.fields ?? [];
    if (fields.some(([n]) => n === 'model' || n === 'file')) throw CopepodError.invalidArgument('fields must not contain `model` or `file`');
    if (fields.some(([n, v]) => n === 'stream' && v.toLowerCase() === 'true')) {
      throw CopepodError.invalidArgument('streaming transcription is not supported by aiTranscribe');
    }
    const form = new FormData();
    form.append('model', request.model);
    for (const [n, v] of fields) form.append(n, v);
    form.append('file', toBlob(request.bytes), request.filename);
    const res = await this.c.send({
      method: 'POST',
      path: `${userPrefix(orgId, appId, collection)}/audio/transcriptions`,
      body: form,
      headers: idempotencyKey != null ? { 'Idempotency-Key': idempotencyKey } : undefined,
      idempotent: idempotencyKey != null,
    });
    return aiResponse(res);
  }
// @method aiModerations
  async aiModerations(orgId: string, appId: string, collection: string, body: JsonValue): Promise<JsonValue> {
    const res = await this.aiPostJson(orgId, appId, collection, '/moderations', body, null);
    return (await aiResponse<JsonValue>(res)).body;
  }
// @method aiChatModerations
  async aiChatModerations(orgId: string, appId: string, collection: string, body: JsonValue): Promise<JsonValue> {
    const res = await this.aiPostJson(orgId, appId, collection, '/chat/moderations', body, null);
    return (await aiResponse<JsonValue>(res)).body;
  }
// @method appAiModerations
  async appAiModerations(orgId: string, appId: string, body: JsonValue, chat: boolean, userId?: string | null): Promise<JsonValue> {
    validateBody(body);
    return this.c.json({
      method: 'POST',
      path: `${base(orgId, appId)}/ai/v1/${chat ? 'chat/moderations' : 'moderations'}`,
      json: body,
      auth: 'apiKey',
      userId: userId ?? undefined,
    });
  }
// @extra
  private async aiPostJson(
    orgId: string,
    appId: string,
    collection: string,
    route: string,
    body: JsonValue,
    idempotencyKey: string | null | undefined,
    stream = false,
    signal?: AbortSignal,
  ): Promise<Response> {
    validateBody(body);
    validateAiIdempotencyKey(idempotencyKey);
    return this.c.send({
      method: 'POST',
      path: `${userPrefix(orgId, appId, collection)}${route}`,
      json: body,
      headers: idempotencyKey != null ? { 'Idempotency-Key': idempotencyKey } : undefined,
      idempotent: idempotencyKey != null,
      stream,
      signal,
    });
  }
// @method aiGatewayBaseUrl
  /**
   * Base URL for a Mistral-compatible client. The SDK sends nothing to it, so the ids are not
   * checked here; set that client's bearer to the app-user access token.
   */
  aiGatewayBaseUrl(orgId: string, appId: string, collection: string): string {
    return `${this.c.baseUrl}api/platform/orgs/${orgId}/apps/${appId}/auth/${collection}/me/ai`;
  }
