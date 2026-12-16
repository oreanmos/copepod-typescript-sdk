// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

/**
 * `{name}` of `GET`/`PATCH auth/{collection}/me/profile`; an empty stored
 * name reads as `None`.
 */
export interface AppProfile {
  name?: string | null;
}
