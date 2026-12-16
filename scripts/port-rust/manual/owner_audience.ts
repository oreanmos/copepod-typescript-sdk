// @imports
import type { QueryParams } from '../core/path.js';
// @imports
import { isIpAddress } from './audience.js';
// @top
const MAX_EMAIL_CHARS = 254;
const MAX_DISPLAY_NAME_CHARS = 80;
const MAX_SITE_URL_BYTES = 200;
const MAX_CONSENT_CHARS = 300;
const MAX_SUBJECT_CHARS = 150;
const MAX_ISSUE_BODY_BYTES = 200 * 1024;

const chars = (s: string): number => Array.from(s).length;

function checkConsent(text: string): void {
  if (text.trim() === '' || chars(text) > MAX_CONSENT_CHARS) throw CopepodError.invalidArgument('consent text must contain 1-300 characters');
}

function checkEmail(label: string, email: string): void {
  const e = email.trim();
  if (chars(e) > MAX_EMAIL_CHARS || !looksLikeEmailAddress(e)) {
    throw CopepodError.invalidArgument(`${label} must be a valid address of at most 254 characters`);
  }
}

function validateAudience(req: PutOwnerAudience): void {
  if (req.display_name.trim() === '' || chars(req.display_name) > MAX_DISPLAY_NAME_CHARS) {
    throw CopepodError.invalidArgument('display name must contain 1-80 characters');
  }
  if (!req.site_url.startsWith('https://') || byteLen(req.site_url) > MAX_SITE_URL_BYTES) {
    throw CopepodError.invalidArgument('site URL must be an https:// URL of at most 200 bytes');
  }
  checkConsent(req.consent_text);
}

function validateSubscriber(req: CreateOwnerSubscriber): void {
  checkEmail('subscriber email', req.email);
  checkConsent(req.consent_text);
  if (!isIpAddress(req.client_ip.trim())) {
    throw CopepodError.invalidArgument('client_ip must be a single IP address; if you have an X-Forwarded-For list, pass its first hop');
  }
}

function validateIssue(req: CreateOwnerIssue): void {
  if (req.subject.trim() === '' || chars(req.subject) > MAX_SUBJECT_CHARS || /[\r\n\0]/.test(req.subject)) {
    throw CopepodError.invalidArgument('subject must contain 1-150 characters without line breaks');
  }
  if (req.body_html.trim() === '' || byteLen(req.body_html) > MAX_ISSUE_BODY_BYTES || req.body_html.includes('\0')) {
    throw CopepodError.invalidArgument('body_html must be 1 byte to 200 KiB without null bytes');
  }
}

function subscriberQuery(q: SubscriberQuery): QueryParams {
  if (q.status != null && !['pending', 'confirmed', 'unsubscribed'].includes(q.status)) {
    throw CopepodError.invalidArgument('subscriber status filter must be a known status');
  }
  return [['status', q.status], ['q', q.q], ['limit', q.limit], ['offset', q.offset]];
}

function ownerBase(orgId: string, appId: string, ownerUserId: string): string {
  validateAppScope(orgId, appId);
  validateResourceId('owner user ID', ownerUserId);
  return `api/platform/orgs/${orgId}/apps/${appId}/owner-audiences/${ownerUserId}`;
}

function meBase(orgId: string, appId: string, collection: string): string {
  validateAppScope(orgId, appId);
  validateResourceId('collection', collection);
  return `api/platform/orgs/${orgId}/apps/${appId}/auth/${collection}/me/audience`;
}
// @method putOwnerAudience
  async putOwnerAudience(orgId: string, appId: string, ownerUserId: string, req: PutOwnerAudience): Promise<OwnerAudience> {
    const path = ownerBase(orgId, appId, ownerUserId);
    validateAudience(req);
    return this.c.json({ method: 'PUT', path, json: req, auth: 'apiKey' });
  }
// @method createOwnerSubscriber
  async createOwnerSubscriber(orgId: string, appId: string, ownerUserId: string, req: CreateOwnerSubscriber): Promise<OwnerAccepted> {
    const path = `${ownerBase(orgId, appId, ownerUserId)}/subscribers`;
    validateSubscriber(req);
    return this.c.json({ method: 'POST', path, json: req, auth: 'apiKey' });
  }
// @method createOwnerIssue
  async createOwnerIssue(orgId: string, appId: string, ownerUserId: string, req: CreateOwnerIssue): Promise<OwnerIssue> {
    const path = `${ownerBase(orgId, appId, ownerUserId)}/issues`;
    validateIssue(req);
    return this.c.json({ method: 'POST', path, json: req, auth: 'apiKey' });
  }
// @method testOwnerIssue
  async testOwnerIssue(orgId: string, appId: string, ownerUserId: string, issueId: string, to: string): Promise<OwnerAccepted> {
    validateResourceId('issue ID', issueId);
    checkEmail('test recipient', to);
    const path = `${ownerBase(orgId, appId, ownerUserId)}/issues/${issueId}/test`;
    return this.c.json({ method: 'POST', path, json: { to }, auth: 'apiKey' });
  }
// @method sendOwnerIssue
  async sendOwnerIssue(orgId: string, appId: string, ownerUserId: string, issueId: string): Promise<OwnerAccepted> {
    validateResourceId('issue ID', issueId);
    return this.c.json({ method: 'POST', path: `${ownerBase(orgId, appId, ownerUserId)}/issues/${issueId}/send`, auth: 'apiKey' });
  }
// @method meAudience
  async meAudience(orgId: string, appId: string, collection: string): Promise<OwnerAudience> {
    return this.c.json({ method: 'GET', path: meBase(orgId, appId, collection), auth: 'bearer' });
  }
// @method meAudienceSubscribers
  async meAudienceSubscribers(orgId: string, appId: string, collection: string, q: SubscriberQuery): Promise<OwnerPage<OwnerSubscriber>> {
    const path = `${meBase(orgId, appId, collection)}/subscribers`;
    return this.c.json({ method: 'GET', path, query: subscriberQuery(q), auth: 'bearer' });
  }
// @method meAudienceSubscribersCsv
  async meAudienceSubscribersCsv(orgId: string, appId: string, collection: string, q: SubscriberQuery): Promise<string> {
    const path = `${meBase(orgId, appId, collection)}/subscribers.csv`;
    return this.c.text({ method: 'GET', path, query: subscriberQuery(q), auth: 'bearer' });
  }
// @method meDeleteAudienceSubscriber
  async meDeleteAudienceSubscriber(orgId: string, appId: string, collection: string, id: string): Promise<void> {
    validateResourceId('subscriber ID', id);
    return this.c.empty({ method: 'DELETE', path: `${meBase(orgId, appId, collection)}/subscribers/${id}`, auth: 'bearer' });
  }
// @method meAudienceIssues
  async meAudienceIssues(orgId: string, appId: string, collection: string, limit: number, offset: number): Promise<OwnerPage<OwnerIssue>> {
    return this.c.json({ method: 'GET', path: `${meBase(orgId, appId, collection)}/issues`, query: [['limit', limit], ['offset', offset]], auth: 'bearer' });
  }
