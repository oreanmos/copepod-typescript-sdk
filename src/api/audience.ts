// Generated from copepod-rust-sdk src/api/audience.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/audience.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { CopepodError } from '../core/errors.js';
import { seg } from '../core/path.js';
import { byteLen, looksLikeEmailAddress, validateAppScope } from '../core/validate.js';
import type { ActiveAnnouncement, CreateLeadRequest, CreateLeadResponse } from '../models/index.js';

const MAX_EMAIL_BYTES = 320;
const MAX_ACQUISITION_BYTES = 200;
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/;

/** The consent text shown to the visitor: 1-500 characters without null bytes. */
export function validateConsentText(text: string): void {
  const t = text.trim();
  const n = Array.from(t).length;
  if (n < 1 || n > 500 || t.includes('\0')) {
    throw CopepodError.invalidArgument('consent text must contain 1-500 characters without null bytes');
  }
}

/** A single IPv4 or IPv6 address (no port, no zone). */
export function isIpAddress(value: string): boolean {
  const v = value.trim();
  if (/^((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/.test(v)) return true;
  if (!v.includes(':') || /[^0-9A-Fa-f:.]/.test(v)) return false;
  try {
    new URL(`http://[${v}]/`);
    return true;
  } catch {
    return false;
  }
}

function checkAcquisitionField(name: string, value: string): string {
  const v = value.trim();
  if (byteLen(v) > MAX_ACQUISITION_BYTES || CONTROL.test(v)) {
    throw CopepodError.invalidArgument(`acquisition ${name} must be at most 200 bytes without control characters`);
  }
  return v;
}

function validateLead(lead: CreateLeadRequest): CreateLeadRequest {
  if (!/^[a-z][a-z0-9_]{0,39}$/.test(lead.list_key)) throw CopepodError.invalidArgument('list key must match ^[a-z][a-z0-9_]{0,39}$');
  const email = lead.email.trim();
  if (byteLen(email) > MAX_EMAIL_BYTES || CONTROL.test(email) || !looksLikeEmailAddress(email)) {
    throw CopepodError.invalidArgument('lead email must be a valid address of at most 320 bytes');
  }
  validateConsentText(lead.consent_text);
  const out: CreateLeadRequest = { ...lead };
  if (lead.country != null) {
    const country = lead.country.trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(country)) throw CopepodError.invalidArgument('country must be an ISO 3166-1 alpha-2 code');
    out.country = country;
  }
  if (lead.client_ip != null && !isIpAddress(lead.client_ip)) {
    throw CopepodError.invalidArgument('client_ip must be a single IP address; if you have an X-Forwarded-For list, pass its first hop');
  }
  const a = lead.acquisition;
  if (a) {
    for (const [name, value] of [
      ['utm_source', a.utm_source],
      ['utm_medium', a.utm_medium],
      ['utm_campaign', a.utm_campaign],
      ['ref', a.ref],
      ['referrer_host', a.referrer_host],
    ] as const) {
      if (value != null) checkAcquisitionField(name, value);
    }
    if (a.landing_path != null) {
      const p = checkAcquisitionField('landing_path', a.landing_path);
      if (p && !p.startsWith('/')) throw CopepodError.invalidArgument('acquisition landing_path must start with /');
    }
  }
  return out;
}

export class AudienceApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Add a visitor to an audience list (double opt-in) via
   * `POST /api/platform/orgs/{org}/apps/{app}/leads`.
   *
   * Requires an API key with scope `leads:write`; no Bearer token is sent.
   * Arguments are validated before any request and rejected with
   * `CopepodError (kind `invalid_argument`)`. Every well-formed request answers
   * `accepted: true` whether the address is new, pending, confirmed or
   * unsubscribed, so show the same message in every case.
   *
   * Server errors arrive as `CopepodError::Api`; branch on its `code`,
   * not the message: 400 `invalid_lead`, 422 `turnstile_failed`, 429
   * `rate_limited`, 503 `turnstile_unavailable` or `audience_upgrading`.
   * 401, 403 (missing scope, wrong or inactive app), 404 and 503 (the
   * server has no `COPEPOD_EXTERNAL_URL`) carry no `code`. See
   * `docs/audience.md`.
   */
  async createLead(orgId: string, appId: string, lead: CreateLeadRequest): Promise<CreateLeadResponse> {
    validateAppScope(orgId, appId);
    const body = validateLead(lead);
    return this.c.json({ method: 'POST', path: `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/leads`, auth: 'apiKey', json: body });
  }

  /**
   * List the announcements currently active for an app via
   * `GET /api/platform/orgs/{org}/apps/{app}/announcements/active`.
   *
   * Requires an API key with scope `announcements:read`; no Bearer token is
   * sent. Returns at most 20 items, most severe first. The server marks the
   * response `Cache-Control: private, max-age=60`: call at most once a
   * minute per process and cache the result.
   */
  async listActiveAnnouncements(orgId: string, appId: string): Promise<ActiveAnnouncement[]> {
    validateAppScope(orgId, appId);
    const body = await this.c.json<{ announcements: ActiveAnnouncement[] }>({
      method: 'GET',
      path: `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/announcements/active`,
      auth: 'apiKey',
    });
    return body.announcements;
  }
}
