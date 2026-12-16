// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

/**
 * One file of the library, as the media routes answer it.
 */
export interface ContentMedia {
  id: string;
  /**
   * Raised by every file replacement.
   */
  rev: number;
  filename: string;
  mime: string;
  size: number;
  width?: number | null;
  height?: number | null;
  alt?: string;
  caption?: string;
  /**
   * Whether a live entry uses it.
   */
  public: boolean;
  /**
   * The delivery path, also while the file is private.
   */
  url: string;
  created: string;
  updated: string;
}

/**
 * One place a file is used.
 */
export interface ContentMediaUse {
  entry_id: string;
  type: string;
  title: string;
  field: string;
  /**
   * The live version uses it (otherwise the draft does).
   */
  live: boolean;
}

/**
 * Answer of `GET …/content/media/{id}`: the file and where it is used.
 */
export interface ContentMediaDetail extends ContentMedia {
  used_in?: ContentMediaUse[];
}

/**
 * Answer of `GET …/content/media`.
 */
export interface ContentMediaList {
  items: ContentMedia[];
  page: number;
  per_page: number;
  total_items: number;
  total_pages: number;
  /**
   * Files per filter: `all`, `pictures`, `documents`, `unused`, `no_alt`.
   */
  counts?: Record<string, number>;
}

/**
 * Query of the media list. Unset fields are not sent.
 */
export interface ContentMediaQuery {
  q?: string | null;
  /**
   * `all`, `pictures`, `documents`, `unused` or `no_alt`.
   */
  filter?: string | null;
  page?: number | null;
  /**
   * At most 100.
   */
  per_page?: number | null;
}

/**
 * Body of `PATCH …/content/media/{id}`. Unset fields are left as they are.
 */
export interface ContentMediaUpdate {
  alt?: string | null;
  caption?: string | null;
}
