// Generated from copepod-rust-sdk src/api/email.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/email.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { CopepodError } from '../core/errors.js';
import { seg } from '../core/path.js';
import { byteLen, looksLikeEmailAddress, validateAppScope, validateEmailIdempotencyKey, validateResourceId } from '../core/validate.js';
import { MAX_EMAIL_DELIVERY_STATUS_BATCH } from '../models/index.js';
import type { EmailDeliveryEnqueueResponse, EmailDeliveryStatusBatchResponse, EmailDeliveryStatusResponse, TransactionalEmailRequest } from '../models/index.js';

const MAX_RECIPIENT_BYTES = 320;
const MAX_SUBJECT_BYTES = 255;
const MAX_BODY_HTML_BYTES = 256 * 1024;

function validateEmailRequest(request: TransactionalEmailRequest): void {
  const recipient = request.to.trim();
  if (!recipient || byteLen(recipient) > MAX_RECIPIENT_BYTES || !looksLikeEmailAddress(recipient)) {
    throw CopepodError.invalidArgument('email recipient must be a valid address of at most 320 bytes');
  }
  const subject = request.subject.trim();
  if (!subject || byteLen(subject) > MAX_SUBJECT_BYTES || /[\r\n\0]/.test(subject)) {
    throw CopepodError.invalidArgument('email subject must contain 1-255 bytes without CR, LF, or null characters');
  }
  if (!request.body_html.trim() || byteLen(request.body_html) > MAX_BODY_HTML_BYTES || request.body_html.includes('\0')) {
    throw CopepodError.invalidArgument(`email HTML body must contain 1-${MAX_BODY_HTML_BYTES} bytes without null characters`);
  }
}

function deliveryPath(orgId: string, appId: string, deliveryId: string): string {
  return `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/email/deliveries/${seg('delivery_id', deliveryId)}`;
}

export class EmailApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Durably enqueue a transactional email for an application.
   *
   * `idempotency_key` must contain 1–128 visible ASCII characters. Reusing
   * the key with the same request returns the original delivery; reusing it
   * with different content is rejected by the server.
   *
   * This operation uses the API key configured with
   * `CopepodClient::builder`, not a Bearer token.
   */
  async enqueueTransactionalEmail(orgId: string, appId: string, idempotencyKey: string, request: TransactionalEmailRequest): Promise<EmailDeliveryEnqueueResponse> {
    validateAppScope(orgId, appId);
    validateEmailIdempotencyKey(idempotencyKey);
    validateEmailRequest(request);
    return this.c.json({
      method: 'POST',
      path: `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/email/send`,
      auth: 'apiKey',
      headers: { 'Idempotency-Key': idempotencyKey },
      json: request,
    });
  }

  /**
   * Fetch one transactional email delivery state.
   */
  async getEmailDelivery(orgId: string, appId: string, deliveryId: string): Promise<EmailDeliveryStatusResponse> {
    validateAppScope(orgId, appId);
    validateResourceId('delivery ID', deliveryId);
    return this.c.json({ method: 'GET', path: deliveryPath(orgId, appId, deliveryId), auth: 'apiKey' });
  }

  /**
   * Fetch between 1 and 100 delivery states in one request.
   *
   * The server returns found deliveries in the same order as `delivery_ids`.
   */
  async getEmailDeliveryStatuses(orgId: string, appId: string, deliveryIds: readonly string[]): Promise<EmailDeliveryStatusBatchResponse> {
    validateAppScope(orgId, appId);
    if (deliveryIds.length === 0 || deliveryIds.length > MAX_EMAIL_DELIVERY_STATUS_BATCH) {
      throw CopepodError.invalidArgument(`between 1 and ${MAX_EMAIL_DELIVERY_STATUS_BATCH} email delivery IDs are required`);
    }
    for (const id of deliveryIds) validateResourceId('delivery ID', id);
    return this.c.json({
      method: 'POST',
      path: `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/email/deliveries/status`,
      auth: 'apiKey',
      json: { delivery_ids: [...deliveryIds] },
      idempotent: true,
    });
  }

  /**
   * Retry a terminally failed transactional email delivery.
   */
  async retryEmailDelivery(orgId: string, appId: string, deliveryId: string): Promise<EmailDeliveryStatusResponse> {
    return this.deliveryAction(orgId, appId, deliveryId, 'retry');
  }

  /**
   * Cancel a pending or failed transactional email delivery.
   */
  async cancelEmailDelivery(orgId: string, appId: string, deliveryId: string): Promise<EmailDeliveryStatusResponse> {
    return this.deliveryAction(orgId, appId, deliveryId, 'cancel');
  }

  private async deliveryAction(orgId: string, appId: string, deliveryId: string, action: 'retry' | 'cancel'): Promise<EmailDeliveryStatusResponse> {
    validateAppScope(orgId, appId);
    validateResourceId('delivery ID', deliveryId);
    return this.c.json({ method: 'POST', path: `${deliveryPath(orgId, appId, deliveryId)}/${action}`, auth: 'apiKey' });
  }
}
