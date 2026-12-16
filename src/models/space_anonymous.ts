// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { SpaceKind } from './space.js';

/**
 * What `GET commons/{space_id}` shows anyone: the Space's id, name and kind
 * (always `commons`). The server sends no description.
 */
export interface PublicCommons {
  id: string;
  name: string;
  kind: SpaceKind;
}

/**
 * A signed download link for a file of a publicly readable commons record.
 */
export interface PublicFileUrl {
  /**
   * Server-relative path (`/api/platform/apps/{app}/files/signed/{key}?token=..&expires=..&anon=1`),
   * relative to the Copepod base URL. Fetch it without credentials (see
   * `CopepodClient::download_public_commons_file`); it answers 400 after
   * `expires`, 401 once the app's master switch is off, and is served
   * `no-store`.
   */
  url: string;
  /**
   * Expiry as Unix seconds.
   */
  expires: number;
}

/**
 * Query of the anonymous commons record list. `expand` is refused by the
 * server, so it has no field here.
 */
export interface CommonsRecordsQuery {
  /**
   * Search text: a literal, ASCII case-insensitive contains-match over the
   * collection's visible text fields (at most 100 characters).
   */
  q?: string | null;
  /**
   * At most 8 comparisons, no `~` / `!~`.
   */
  filter?: string | null;
  sort?: string | null;
  fields?: string | null;
  page?: number | null;
  /**
   * At most 100 per page.
   */
  per_page?: number | null;
}
