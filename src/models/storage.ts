// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

/**
 * Options of `crate::CopepodClient::upload_file_with_options`.
 */
export interface UploadOptions {
  /**
   * Ask for a transient file that the server deletes after its TTL.
   */
  transient: boolean;
}

/**
 * The server's answer to a file upload. Fields past `size_bytes` are absent on older servers
 * and on apps without a media policy.
 */
export interface UploadedFile {
  key: string;
  filename: string;
  /**
   * The stored size.
   */
  size_bytes: number;
  content_type?: string | null;
  media_kind?: string | null;
  original_bytes?: number | null;
  optimised?: boolean | null;
  width?: number | null;
  height?: number | null;
  expires_at?: string | null;
}

/**
 * Bytes by media kind.
 */
export interface StorageByKind {
  image: number;
  audio: number;
  other: number;
}

/**
 * The signed-in user's own storage usage.
 */
export interface MeStorageUsage {
  used_bytes: number;
  /**
   * `None` when storage is unlimited.
   */
  limit_bytes?: number | null;
  file_count: number;
  by_kind: StorageByKind;
  optimised_saved_bytes: number;
  computed_at: string;
}
