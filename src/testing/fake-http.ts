// The answers of the fake server: JSON bodies and the server's error shape.

export type FakeRow = Record<string, unknown>;

export class Fail extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code?: string,
    readonly details: FakeRow = {},
  ) {
    super(message);
  }

  toResponse(): Response {
    return json(this.status, {
      status: this.status,
      ...(this.code ? { code: this.code, error: this.code } : {}),
      message: this.message,
      ...this.details,
    });
  }
}

export const json = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

export const empty = (status: number): Response => new Response(null, { status });
