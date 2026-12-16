// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

/**
 * First-touch attribution recorded with a lead. Every field is optional; the
 * server limits each to 200 bytes without control characters.
 */
export interface LeadAcquisition {
  /**
   * `utm_source` query value.
   */
  utm_source?: string | null;
  /**
   * `utm_medium` query value.
   */
  utm_medium?: string | null;
  /**
   * `utm_campaign` query value.
   */
  utm_campaign?: string | null;
  /**
   * Free-form referral code (`ref` on the wire).
   */
  ref?: string | null;
  /**
   * Host of the referring page.
   */
  referrer_host?: string | null;
  /**
   * Landing path; must start with `/` (the server drops any query or fragment).
   */
  landing_path?: string | null;
}

/**
 * Request body for `CopepodClient::create_lead`.
 */
export interface CreateLeadRequest {
  /**
   * Audience list key, `^[a-z][a-z0-9_]{0,39}$`.
   */
  list_key: string;
  /**
   * The visitor's email address (at most 320 bytes).
   */
  email: string;
  /**
   * The consent sentence the visitor saw, verbatim (1-500 characters).
   */
  consent_text: string;
  /**
   * ISO 3166-1 alpha-2 country code. The SDK trims and upper-cases it, as
   * the server does, and sends the normalised value.
   */
  country?: string | null;
  /**
   * First-touch attribution.
   */
  acquisition?: LeadAcquisition | null;
  /**
   * The visitor's IP address (a single IPv4/IPv6 address, not an
   * `X-Forwarded-For` list: pass the first hop). Used by the server for rate
   * limiting and Turnstile only and never stored. The limit is per
   * `(app, client_ip)`; without it, per `(app, connection peer IP)`.
   */
  client_ip?: string | null;
  /**
   * Cloudflare Turnstile token; required only when the app enables Turnstile.
   */
  turnstile_token?: string | null;
}

/**
 * Response of a lead sign-up: always `accepted: true` for a well-formed request.
 */
export interface CreateLeadResponse {
  /**
   * Always `true`; the response never reveals whether the address was known.
   */
  accepted: boolean;
}

/**
 * Marketing opt-in sent with app-user registration.
 */
export interface MarketingConsent {
  /**
   * The consent sentence the user saw, verbatim (1-500 characters).
   */
  consent_text: string;
}

/**
 * Banner severity, ordered by the server `critical`, `warning`, `info`.
 */
export type AnnouncementSeverity =
  | "info" | "warning" | "critical" | (string & {});

/**
 * An announcement currently inside its display window.
 */
export interface ActiveAnnouncement {
  /**
   * Announcement id.
   */
  id: string;
  /**
   * Plain text, 1-280 characters. Render as text, never as markup.
   */
  message: string;
  /**
   * Display severity.
   */
  severity: AnnouncementSeverity;
  /**
   * Optional absolute `https://` link.
   */
  link_url?: string | null;
  /**
   * Start of the window (RFC 3339, UTC).
   */
  starts_at: string;
  /**
   * End of the window, if bounded.
   */
  ends_at?: string | null;
}
