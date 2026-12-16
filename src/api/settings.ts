// Generated from copepod-rust-sdk src/api/settings.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/settings.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import type { JsonValue } from '../core/json.js';
import { seg } from '../core/path.js';
import type { RotateSecretsRequest, SecretRotationResponse, SecretRotationStatusResponse } from '../models/index.js';

export class SettingsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Get platform-wide settings (admin).
   */
  async getPlatformSettings(): Promise<JsonValue> {
    return this.c.get('api/platform/settings');
  }

  /**
   * Update platform-wide settings (admin).
   */
  /** Change instance settings; only the keys in `body` change. The server routes `PATCH` (the Rust SDK sends `PUT`). */
  async updatePlatformSettings(body: object): Promise<JsonValue> {
    return this.c.patch('api/platform/settings', body);
  }

  /**
   * Inspect the staged envelope-encryption root-key rotation.
   */
  async getSecretRotationStatus(): Promise<SecretRotationStatusResponse> {
    return this.c.get('api/platform/settings/rotate');
  }

  /**
   * Rotate or retire the previous envelope-encryption root key.
   *
   * Key material is configured on every server replica and is never sent
   * through this API.
   */
  async rotateSecrets(request: RotateSecretsRequest): Promise<SecretRotationResponse> {
    return this.c.post('api/platform/settings/rotate', request);
  }

  /**
   * Get the email sender configuration for an app.
   */
  async getEmailSender(orgId: string, appId: string): Promise<JsonValue> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/email/sender`);
  }

  /**
   * Create or update the email sender for an app.
   */
  async upsertEmailSender(orgId: string, appId: string, body: object): Promise<JsonValue> {
    return this.c.put(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/email/sender`, body);
  }

  /**
   * Delete the email sender for an app.
   */
  async deleteEmailSender(orgId: string, appId: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/email/sender`);
  }

  /**
   * List all email templates for an app.
   */
  async listEmailTemplates(orgId: string, appId: string): Promise<JsonValue> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/email/templates`);
  }

  /**
   * Get a specific email template by purpose.
   */
  async getEmailTemplate(orgId: string, appId: string, purpose: string): Promise<JsonValue> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/email/templates/${seg('purpose', purpose)}`);
  }

  /**
   * Create or update an email template.
   */
  async upsertEmailTemplate(orgId: string, appId: string, purpose: string, body: object): Promise<JsonValue> {
    return this.c.put(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/email/templates/${seg('purpose', purpose)}`, body);
  }

  /**
   * Delete an email template.
   */
  async deleteEmailTemplate(orgId: string, appId: string, purpose: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/email/templates/${seg('purpose', purpose)}`);
  }

  /**
   * Send a test email for an app.
   */
  async sendTestEmail(orgId: string, appId: string, body: object): Promise<JsonValue> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/email/test`, body);
  }
}
