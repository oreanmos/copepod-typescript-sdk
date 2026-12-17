// Generated from copepod-rust-sdk src/scoped by scripts/port-rust/client.mjs. Do not edit.
import type { CopepodClient } from './client.js';
import type { JsonValue } from './core/json.js';
import type { RecordQueryBuilder } from './core/query.js';
import type { AbuseSignalReceipt, AbuseSignalRequest, AccountErased, ActiveAnnouncement, AiModelsResponse, AiResponse, AiTranscriptionRequest, AnalyticsEvent, AppLoginResult, AppMigration, AppRegisterRequest, AppRegisterResponse, AppUserTrust, AuthResponse, ContentDeliveryEntry, ContentDeliveryOptions, ContentDeliveryQuery, ContentEntriesQuery, ContentEntry, ContentEntryList, ContentInvite, ContentMedia, ContentMediaDetail, ContentMediaList, ContentMediaQuery, ContentMediaUpdate, ContentMember, ContentMemberList, ContentMemberRole, ContentPreviewToken, ContentPublishRequest, ContentReportPage, ContentReportQuery, ContentReportReceipt, ContentReportRequest, ContentSettings, ContentSettingsUpdate, ContentSitemapItem, ContentTypeInfo, ContentTypeInput, ContentTypePutResult, ContentTypeSummary, ContentVersion, ContentVersionSummary, ContentWebhookTest, CreateLeadRequest, CreateLeadResponse, CreateOwnerIssue, CreateOwnerSubscriber, DecideOutcome, DecideRequest, DecideResponse, Donation, DonationConsent, DonationConsentResult, DonationCreated, DonationStatus, DonationsDeleted, EmailDeliveryEnqueueResponse, EmailDeliveryStatusBatchResponse, EmailDeliveryStatusResponse, FlaggedAppUsers, ItemsResponse, ListResult, MfaEnrollResponse, MigrationInput, MigrationSyncResponse, ModerateRequest, ModerateResponse, ModerationOutcomeRequest, ModerationOutcomeResponse, MyRestrictions, OwnerAccepted, OwnerAudience, OwnerIssue, OwnerPage, OwnerSubscriber, PutOwnerAudience, ResolveReviewRequest, ResolveReviewResponse, RestrictionScope, ReviewQueuePage, ReviewQueueQuery, SubscriberQuery, SuspensionState, TrackEventsResponse, TransactionalEmailRequest, TrustActionPage, TrustDecisionPage, TrustDecisionQuery, UpdateMeRequest, WrongDecisionRequest, WrongDecisionResponse } from './models/index.js';

/** Helpers bound to one organisation (`client.org(id)`). */
export class ScopedOrgClient {
  constructor(
    private readonly client: CopepodClient,
    readonly orgId: string,
  ) {}

  /** Helpers bound to one application of this organisation. */
  app(appId: string): ScopedAppClient {
    return new ScopedAppClient(this.client, this.orgId, appId);
  }
}

/** Helpers bound to one application (`client.app(org, app)` or `client.org(org).app(app)`). */
export class ScopedAppClient {
  constructor(
    private readonly client: CopepodClient,
    readonly orgId: string,
    readonly appId: string,
  ) {}

  /** Product analytics events of this app. */
  analytics(): ScopedAnalyticsClient {
    return new ScopedAnalyticsClient(this.client, this.orgId, this.appId);
  }

  /** App-user auth of one auth collection (`users` by default). */
  auth(collection = 'users'): ScopedAppAuthClient {
    return new ScopedAppAuthClient(this.client, this.orgId, this.appId, collection);
  }

  /** Content types, entries, media and delivery of this app. */
  content(): ScopedContentClient {
    return new ScopedContentClient(this.client, this.orgId, this.appId);
  }

  /** Records of one collection. */
  records(collection: string): ScopedRecordCollectionClient {
    return new ScopedRecordCollectionClient(this.client, this.orgId, this.appId, collection);
  }

  /** Hosted AI of the app users of one auth collection. */
  ai(collection = 'users'): ScopedAiClient {
    return new ScopedAiClient(this.client, this.orgId, this.appId, collection);
  }

  /** Trust and safety. */
  trust(): ScopedTrustClient {
    return new ScopedTrustClient(this.client, this.orgId, this.appId);
  }

  /** Schema migrations. */
  migrations(): ScopedMigrationClient {
    return new ScopedMigrationClient(this.client, this.orgId, this.appId);
  }

  /** Transactional email. */
  email(): ScopedEmailClient {
    return new ScopedEmailClient(this.client, this.orgId, this.appId);
  }

  /** Leads and announcements. */
  audience(): ScopedAudienceClient {
    return new ScopedAudienceClient(this.client, this.orgId, this.appId);
  }

  /** Owner-scoped audiences (one newsletter list per app user). */
  ownerAudience(): ScopedOwnerAudienceClient {
    return new ScopedOwnerAudienceClient(this.client, this.orgId, this.appId);
  }
}

/**
 * Hosted AI gateway helpers bound to an application and an auth collection.
 */
export class ScopedAiClient {
  constructor(
    private readonly client: CopepodClient,
    readonly orgId: string,
    readonly appId: string,
    readonly collection: string,
  ) {}

  /**
   * See `ai.aiGatewayBaseUrl`.
   */
  gatewayBaseUrl(): string {
    return this.client.ai.aiGatewayBaseUrl(this.orgId, this.appId, this.collection);
  }

  /**
   * See `ai.getAiModels`.
   */
  async models(): Promise<AiModelsResponse> {
    return this.client.ai.getAiModels(this.orgId, this.appId, this.collection);
  }

  /**
   * See `ai.aiRealtimeUrl`.
   */
  realtimeUrl(model: string): string {
    return this.client.ai.aiRealtimeUrl(this.orgId, this.appId, this.collection, model);
  }

  /**
   * See `ai.aiChat`.
   */
  async chat(body: JsonValue, idempotencyKey?: string | null): Promise<AiResponse<JsonValue>> {
    return this.client.ai.aiChat(this.orgId, this.appId, this.collection, body, idempotencyKey);
  }

  /**
   * See `ai.aiChatStream`.
   */
  async chatStream(body: JsonValue, idempotencyKey?: string | null, signal?: AbortSignal): Promise<AsyncGenerator<JsonValue>> {
    return this.client.ai.aiChatStream(this.orgId, this.appId, this.collection, body, idempotencyKey, signal);
  }

  /**
   * See `ai.aiEmbeddings`.
   */
  async embeddings(body: JsonValue, idempotencyKey?: string | null): Promise<AiResponse<JsonValue>> {
    return this.client.ai.aiEmbeddings(this.orgId, this.appId, this.collection, body, idempotencyKey);
  }

  /**
   * See `ai.aiOcr`.
   */
  async ocr(body: JsonValue, idempotencyKey?: string | null): Promise<AiResponse<JsonValue>> {
    return this.client.ai.aiOcr(this.orgId, this.appId, this.collection, body, idempotencyKey);
  }

  /**
   * See `ai.aiUploadFile`.
   */
  async uploadFile(bytes: Blob | ArrayBuffer | Uint8Array<ArrayBuffer>, filename: string, idempotencyKey?: string | null): Promise<JsonValue> {
    return this.client.ai.aiUploadFile(this.orgId, this.appId, this.collection, bytes, filename, idempotencyKey);
  }

  /**
   * See `ai.aiFileUrl`.
   */
  async fileUrl(fileId: string, expiryHours: number): Promise<JsonValue> {
    return this.client.ai.aiFileUrl(this.orgId, this.appId, this.collection, fileId, expiryHours);
  }

  /**
   * See `ai.aiDeleteFile`.
   */
  async deleteFile(fileId: string): Promise<void> {
    return this.client.ai.aiDeleteFile(this.orgId, this.appId, this.collection, fileId);
  }

  /**
   * See `ai.aiTranscribe`.
   */
  async transcribe(request: AiTranscriptionRequest, idempotencyKey?: string | null): Promise<AiResponse<JsonValue>> {
    return this.client.ai.aiTranscribe(this.orgId, this.appId, this.collection, request, idempotencyKey);
  }

  /**
   * See `ai.aiModerations`.
   */
  async moderations(body: JsonValue): Promise<JsonValue> {
    return this.client.ai.aiModerations(this.orgId, this.appId, this.collection, body);
  }

  /**
   * See `ai.aiChatModerations`.
   */
  async chatModerations(body: JsonValue): Promise<JsonValue> {
    return this.client.ai.aiChatModerations(this.orgId, this.appId, this.collection, body);
  }

  /**
   * See `aiLaya.aiDecide`.
   */
  async decide(request: DecideRequest): Promise<DecideResponse> {
    return this.client.aiLaya.aiDecide(this.orgId, this.appId, this.collection, request);
  }

  /**
   * See `aiLaya.aiDecideWithApiKey`.
   */
  async decideWithApiKey(request: DecideRequest, userId?: string | null): Promise<DecideResponse> {
    return this.client.aiLaya.aiDecideWithApiKey(this.orgId, this.appId, request, userId);
  }

  /**
   * See `aiLaya.aiDecideOutcome`.
   */
  async decideOutcome(decisionId: string, outcome: DecideOutcome): Promise<void> {
    return this.client.aiLaya.aiDecideOutcome(this.orgId, this.appId, this.collection, decisionId, outcome);
  }

  /**
   * See `aiLaya.aiDecideOutcomeWithApiKey`.
   */
  async decideOutcomeWithApiKey(decisionId: string, outcome: DecideOutcome): Promise<void> {
    return this.client.aiLaya.aiDecideOutcomeWithApiKey(this.orgId, this.appId, decisionId, outcome);
  }

  /**
   * See `aiLaya.aiDonationsStatus`.
   */
  async donationsStatus(): Promise<DonationStatus> {
    return this.client.aiLaya.aiDonationsStatus(this.orgId, this.appId, this.collection);
  }

  /**
   * See `aiLaya.aiSetDonationConsent`.
   */
  async setDonationConsent(consent: DonationConsent): Promise<DonationConsentResult> {
    return this.client.aiLaya.aiSetDonationConsent(this.orgId, this.appId, this.collection, consent);
  }

  /**
   * See `aiLaya.aiDonate`.
   */
  async donate(donation: Donation): Promise<DonationCreated> {
    return this.client.aiLaya.aiDonate(this.orgId, this.appId, this.collection, donation);
  }

  /**
   * See `aiLaya.aiDeleteDonations`.
   */
  async deleteDonations(): Promise<DonationsDeleted> {
    return this.client.aiLaya.aiDeleteDonations(this.orgId, this.appId, this.collection);
  }
}

/**
 * Analytics helpers bound to an organization and application. Calls
 * authenticate with the client's API key.
 */
export class ScopedAnalyticsClient {
  constructor(
    private readonly client: CopepodClient,
    readonly orgId: string,
    readonly appId: string,
  ) {}

  /**
   * Send a batch of analytics events; see
   * `analytics.trackEvents`(crate::CopepodClient::track_events).
   */
  async track(events: readonly AnalyticsEvent[]): Promise<TrackEventsResponse> {
    return this.client.analytics.trackEvents(this.orgId, this.appId, events);
  }
}

/**
 * Audience helpers (leads and announcements) bound to an organization and
 * application. Both calls authenticate with the client's API key.
 */
export class ScopedAudienceClient {
  constructor(
    private readonly client: CopepodClient,
    readonly orgId: string,
    readonly appId: string,
  ) {}

  /**
   * Add a visitor to an audience list; see `audience.createLead`.
   */
  async createLead(lead: CreateLeadRequest): Promise<CreateLeadResponse> {
    return this.client.audience.createLead(this.orgId, this.appId, lead);
  }

  /**
   * List active announcements; see `audience.listActiveAnnouncements`.
   */
  async activeAnnouncements(): Promise<ActiveAnnouncement[]> {
    return this.client.audience.listActiveAnnouncements(this.orgId, this.appId);
  }
}

/**
 * App auth helpers bound to a specific auth collection.
 */
export class ScopedAppAuthClient {
  constructor(
    private readonly client: CopepodClient,
    readonly orgId: string,
    readonly appId: string,
    readonly collection: string,
  ) {}

  /**
   * Log in as an app user.
   */
  async login(identity: string, password: string): Promise<AppLoginResult> {
    return this.client.appAuth.appLogin(this.orgId, this.appId, this.collection, identity, password);
  }

  /**
   * Register a new app user.
   */
  async register(body: AppRegisterRequest): Promise<AppRegisterResponse> {
    return this.client.appAuth.appRegister(this.orgId, this.appId, this.collection, body);
  }

  /**
   * Refresh the current app user token.
   */
  async refresh(): Promise<AuthResponse> {
    return this.client.appAuth.appRefresh(this.orgId, this.appId, this.collection);
  }

  /**
   * Request email verification for an app user.
   */
  async requestVerification(email: string): Promise<void> {
    return this.client.appAuth.requestVerification(this.orgId, this.appId, this.collection, email);
  }

  /**
   * Request email verification for an app user in one language for that mail only.
   */
  async requestVerificationWithLocale(email: string, locale?: string | null): Promise<void> {
    return this.client.appAuth.requestVerificationWithLocale(this.orgId, this.appId, this.collection, email, locale);
  }

  /**
   * Confirm email verification for an app user.
   */
  async confirmVerification(token: string): Promise<void> {
    return this.client.appAuth.confirmVerification(this.orgId, this.appId, this.collection, token);
  }

  /**
   * Request a password reset for an app user.
   */
  async requestPasswordReset(email: string): Promise<void> {
    return this.client.appAuth.requestPasswordReset(this.orgId, this.appId, this.collection, email);
  }

  /**
   * Request a password reset for an app user in one language for that mail only.
   */
  async requestPasswordResetWithLocale(email: string, locale?: string | null): Promise<void> {
    return this.client.appAuth.requestPasswordResetWithLocale(this.orgId, this.appId, this.collection, email, locale);
  }

  /**
   * Confirm a password reset for an app user.
   */
  async confirmPasswordReset(token: string, password: string): Promise<void> {
    return this.client.appAuth.confirmPasswordReset(this.orgId, this.appId, this.collection, token, password);
  }

  /**
   * Request an email change for the current app user.
   */
  async requestEmailChange(newEmail: string): Promise<void> {
    return this.client.appAuth.requestEmailChange(this.orgId, this.appId, this.collection, newEmail);
  }

  /**
   * Request an email change for the current app user in one language for that mail only.
   */
  async requestEmailChangeWithLocale(newEmail: string, locale?: string | null): Promise<void> {
    return this.client.appAuth.requestEmailChangeWithLocale(this.orgId, this.appId, this.collection, newEmail, locale);
  }

  /**
   * Request a magic-link sign-in mail in one language for that mail only.
   */
  async requestMagicLink(email: string, locale?: string | null): Promise<void> {
    return this.client.appAuth.requestMagicLink(this.orgId, this.appId, this.collection, email, locale);
  }

  /**
   * Update the current app user's own auth record (today: `locale`).
   */
  async updateMe(body: UpdateMeRequest): Promise<JsonValue> {
    return this.client.appAuth.updateMe(this.orgId, this.appId, this.collection, body);
  }

  /**
   * Confirm an email change for the current app user.
   */
  async confirmEmailChange(token: string): Promise<void> {
    return this.client.appAuth.confirmEmailChange(this.orgId, this.appId, this.collection, token);
  }

  /**
   * Start app MFA enrollment.
   */
  async mfaEnroll(): Promise<MfaEnrollResponse> {
    return this.client.appAuth.appMfaEnroll(this.orgId, this.appId, this.collection);
  }

  /**
   * Confirm app MFA enrollment.
   */
  async mfaConfirmEnroll(code: string): Promise<void> {
    return this.client.appAuth.appMfaConfirmEnroll(this.orgId, this.appId, this.collection, code);
  }

  /**
   * Disable app MFA.
   */
  async mfaDisable(code: string): Promise<void> {
    return this.client.appAuth.appMfaDisable(this.orgId, this.appId, this.collection, code);
  }

  /**
   * Verify an MFA challenge during login.
   */
  async mfaVerify(mfaToken: string, code: string): Promise<AuthResponse> {
    return this.client.appAuth.appMfaVerify(this.orgId, this.appId, this.collection, mfaToken, code);
  }

  /**
   * Use a recovery code during MFA login.
   */
  async mfaRecovery(mfaToken: string, recoveryCode: string): Promise<AuthResponse> {
    return this.client.appAuth.appMfaRecovery(this.orgId, this.appId, this.collection, mfaToken, recoveryCode);
  }

  /**
   * Erase the account an erasure token was issued for. See
   * `appAuth.appEraseAccount`.
   */
  async eraseAccount(erasureToken: string): Promise<AccountErased> {
    return this.client.appAuth.appEraseAccount(this.orgId, this.appId, this.collection, erasureToken);
  }
}

/**
 * Content-management helpers bound to an organization and application.
 */
export class ScopedContentClient {
  constructor(
    private readonly client: CopepodClient,
    readonly orgId: string,
    readonly appId: string,
  ) {}

  /**
   * List the app's content types.
   */
  async listTypes(): Promise<ItemsResponse<ContentTypeSummary>> {
    return this.client.content.listContentTypes(this.orgId, this.appId);
  }

  /**
   * Read one content type. See `content.getContentType`.
   */
  async getType(typeName: string): Promise<ContentTypeInfo> {
    return this.client.content.getContentType(this.orgId, this.appId, typeName);
  }

  /**
   * Create or change a content type. See `content.putContentType`.
   */
  async putType(typeName: string, input: ContentTypeInput, dryRun: boolean): Promise<ContentTypePutResult> {
    return this.client.content.putContentType(this.orgId, this.appId, typeName, input, dryRun);
  }

  /**
   * Take a type back from code. See `content.manageContentTypeHere`.
   */
  async manageTypeHere(typeName: string): Promise<ContentTypeInfo> {
    return this.client.content.manageContentTypeHere(this.orgId, this.appId, typeName);
  }

  /**
   * Delete an empty type. See `content.deleteContentType`.
   */
  async deleteType(typeName: string): Promise<void> {
    return this.client.content.deleteContentType(this.orgId, this.appId, typeName);
  }

  /**
   * List the entries of a type. See `content.listContentEntries`.
   */
  async listEntries(typeName: string, query: ContentEntriesQuery = {}): Promise<ContentEntryList> {
    return this.client.content.listContentEntries(this.orgId, this.appId, typeName, query);
  }

  /**
   * Create a draft entry. See `content.createContentEntry`.
   */
  async createEntry(typeName: string, data: JsonValue, idempotencyKey?: string | null): Promise<ContentEntry> {
    return this.client.content.createContentEntry(this.orgId, this.appId, typeName, data, idempotencyKey);
  }

  /**
   * Read one entry. See `content.getContentEntry`.
   */
  async getEntry(entryId: string): Promise<ContentEntry> {
    return this.client.content.getContentEntry(this.orgId, this.appId, entryId);
  }

  /**
   * Save the whole draft of an entry. See `content.saveContentDraft`.
   */
  async saveDraft(entryId: string, rev: number, data: JsonValue): Promise<ContentEntry> {
    return this.client.content.saveContentDraft(this.orgId, this.appId, entryId, rev, data);
  }

  /**
   * Throw the draft away. See `contentVersions.discardContentDraft`.
   */
  async discardDraft(entryId: string, rev: number): Promise<ContentEntry> {
    return this.client.contentVersions.discardContentDraft(this.orgId, this.appId, entryId, rev);
  }

  /**
   * Publish now or later. See `contentVersions.publishContentEntry`.
   */
  async publish(entryId: string, request: ContentPublishRequest): Promise<ContentEntry> {
    return this.client.contentVersions.publishContentEntry(this.orgId, this.appId, entryId, request);
  }

  /**
   * Cancel a waiting publish or take-down. See `contentVersions.cancelContentSchedule`.
   */
  async cancelSchedule(entryId: string, rev: number): Promise<ContentEntry> {
    return this.client.contentVersions.cancelContentSchedule(this.orgId, this.appId, entryId, rev);
  }

  /**
   * Take an entry off the website. See `contentVersions.unpublishContentEntry`.
   */
  async unpublish(entryId: string, rev: number, at: string | null = null): Promise<ContentEntry> {
    return this.client.contentVersions.unpublishContentEntry(this.orgId, this.appId, entryId, rev, at);
  }

  /**
   * Copy an entry as a new draft. See `contentVersions.duplicateContentEntry`.
   */
  async duplicate(entryId: string): Promise<ContentEntry> {
    return this.client.contentVersions.duplicateContentEntry(this.orgId, this.appId, entryId);
  }

  /**
   * Delete an entry that is not live. See `contentVersions.deleteContentEntry`.
   */
  async deleteEntry(entryId: string, rev: number): Promise<void> {
    return this.client.contentVersions.deleteContentEntry(this.orgId, this.appId, entryId, rev);
  }

  /**
   * List the published versions. See `contentVersions.listContentVersions`.
   */
  async listVersions(entryId: string): Promise<ItemsResponse<ContentVersionSummary>> {
    return this.client.contentVersions.listContentVersions(this.orgId, this.appId, entryId);
  }

  /**
   * Read one version. See `contentVersions.getContentVersion`.
   */
  async getVersion(entryId: string, version: number): Promise<ContentVersion> {
    return this.client.contentVersions.getContentVersion(this.orgId, this.appId, entryId, version);
  }

  /**
   * Copy a version into the draft. See `contentVersions.restoreContentVersion`.
   */
  async restoreVersion(entryId: string, version: number, rev: number): Promise<ContentEntry> {
    return this.client.contentVersions.restoreContentVersion(this.orgId, this.appId, entryId, version, rev);
  }

  /**
   * Send a draft in for review. See `contentMembers.submitContentEntry`.
   */
  async submit(entryId: string, rev: number, note: string): Promise<ContentEntry> {
    return this.client.contentMembers.submitContentEntry(this.orgId, this.appId, entryId, rev, note);
  }

  /**
   * Send a submitted draft back to its writer. See
   * `contentMembers.sendBackContentEntry`.
   */
  async sendBack(entryId: string, rev: number, note: string): Promise<ContentEntry> {
    return this.client.contentMembers.sendBackContentEntry(this.orgId, this.appId, entryId, rev, note);
  }

  /**
   * List the people who write for the app and the waiting invitations. See
   * `contentMembers.listContentMembers`.
   */
  async listMembers(): Promise<ContentMemberList> {
    return this.client.contentMembers.listContentMembers(this.orgId, this.appId);
  }

  /**
   * Invite a person to write or publish. See `contentMembers.inviteContentMember`.
   */
  async inviteMember(email: string, role: ContentMemberRole): Promise<ContentInvite> {
    return this.client.contentMembers.inviteContentMember(this.orgId, this.appId, email, role);
  }

  /**
   * Cancel an invitation. See `contentMembers.revokeContentInvite`.
   */
  async revokeInvite(inviteId: string): Promise<void> {
    return this.client.contentMembers.revokeContentInvite(this.orgId, this.appId, inviteId);
  }

  /**
   * Make a person a writer or a publisher. See `contentMembers.setContentMemberRole`.
   */
  async setMemberRole(userId: string, role: ContentMemberRole): Promise<ContentMember> {
    return this.client.contentMembers.setContentMemberRole(this.orgId, this.appId, userId, role);
  }

  /**
   * Take a person's access away. See `contentMembers.removeContentMember`.
   */
  async removeMember(userId: string): Promise<void> {
    return this.client.contentMembers.removeContentMember(this.orgId, this.appId, userId);
  }

  /**
   * List the media library. See `contentMedia.listContentMedia`.
   */
  async listMedia(query: ContentMediaQuery = {}): Promise<ContentMediaList> {
    return this.client.contentMedia.listContentMedia(this.orgId, this.appId, query);
  }

  /**
   * Upload a picture or PDF. See `contentMedia.uploadContentMedia`.
   */
  async uploadMedia(bytes: Blob | ArrayBuffer | Uint8Array<ArrayBuffer>, filename: string, mime: string, alt?: string | null, caption?: string | null): Promise<ContentMedia> {
    return this.client.contentMedia.uploadContentMedia(this.orgId, this.appId, bytes, filename, mime, alt, caption);
  }

  /**
   * Read one file and where it is used. See `contentMedia.getContentMedia`.
   */
  async getMedia(mediaId: string): Promise<ContentMediaDetail> {
    return this.client.contentMedia.getContentMedia(this.orgId, this.appId, mediaId);
  }

  /**
   * Change the description or caption. See `contentMedia.updateContentMedia`.
   */
  async updateMedia(mediaId: string, update: ContentMediaUpdate): Promise<ContentMedia> {
    return this.client.contentMedia.updateContentMedia(this.orgId, this.appId, mediaId, update);
  }

  /**
   * Replace the file. See `contentMedia.replaceContentMediaFile`.
   */
  async replaceMediaFile(mediaId: string, bytes: Blob | ArrayBuffer | Uint8Array<ArrayBuffer>, filename: string, mime: string): Promise<ContentMedia> {
    return this.client.contentMedia.replaceContentMediaFile(this.orgId, this.appId, mediaId, bytes, filename, mime);
  }

  /**
   * Delete an unused file. See `contentMedia.deleteContentMedia`.
   */
  async deleteMedia(mediaId: string): Promise<void> {
    return this.client.contentMedia.deleteContentMedia(this.orgId, this.appId, mediaId);
  }

  /**
   * The bytes of a file. See `contentMedia.viewContentMedia`.
   */
  async viewMedia(mediaId: string, width?: number | null): Promise<Uint8Array> {
    return this.client.contentMedia.viewContentMedia(this.orgId, this.appId, mediaId, width);
  }

  /**
   * Read the website settings. See `content.getContentSettings`.
   */
  async settings(): Promise<ContentSettings> {
    return this.client.content.getContentSettings(this.orgId, this.appId);
  }

  /**
   * Save the website settings. See `content.putContentSettings`.
   */
  async putSettings(update: ContentSettingsUpdate): Promise<ContentSettings> {
    return this.client.content.putContentSettings(this.orgId, this.appId, update);
  }

  /**
   * Send a test event to the website. See `content.testContentWebhook`.
   */
  async testWebhook(): Promise<ContentWebhookTest> {
    return this.client.content.testContentWebhook(this.orgId, this.appId);
  }

  /**
   * Mint a preview token for one entry. See `contentDelivery.createContentPreviewToken`.
   */
  async previewToken(entryId: string): Promise<ContentPreviewToken> {
    return this.client.contentDelivery.createContentPreviewToken(this.orgId, this.appId, entryId);
  }

  /**
   * Live entries of a type. See `contentDelivery.listDeliveryEntries`.
   */
  async deliveryList(typeName: string, query: ContentDeliveryQuery = {}): Promise<ListResult<ContentDeliveryEntry>> {
    return this.client.contentDelivery.listDeliveryEntries(this.orgId, this.appId, typeName, query);
  }

  /**
   * One live entry by slug. See `contentDelivery.getDeliveryEntry`.
   */
  async deliveryGet(typeName: string, slug: string, options: ContentDeliveryOptions = {}): Promise<ContentDeliveryEntry> {
    return this.client.contentDelivery.getDeliveryEntry(this.orgId, this.appId, typeName, slug, options);
  }

  /**
   * The entry of a single page. See `contentDelivery.getDeliverySingle`.
   */
  async deliverySingle(typeName: string, options: ContentDeliveryOptions = {}): Promise<ContentDeliveryEntry> {
    return this.client.contentDelivery.getDeliverySingle(this.orgId, this.appId, typeName, options);
  }

  /**
   * Every live address. See `contentDelivery.getDeliverySitemap`.
   */
  async sitemap(): Promise<ItemsResponse<ContentSitemapItem>> {
    return this.client.contentDelivery.getDeliverySitemap(this.orgId, this.appId);
  }

  /**
   * The full URL of a delivery media path. See `contentDelivery.contentMediaUrl`.
   */
  mediaUrl(path: string): string {
    return this.client.contentDelivery.contentMediaUrl(path);
  }

  /**
   * Markdown with its media paths made absolute. See
   * `contentDelivery.absoluteContentMedia`.
   */
  absoluteMedia(markdown: string): string {
    return this.client.contentDelivery.absoluteContentMedia(markdown);
  }
}

/**
 * Transactional email helpers bound to an organization and application.
 */
export class ScopedEmailClient {
  constructor(
    private readonly client: CopepodClient,
    readonly orgId: string,
    readonly appId: string,
  ) {}

  /**
   * Durably enqueue a transactional email.
   */
  async enqueue(idempotencyKey: string, request: TransactionalEmailRequest): Promise<EmailDeliveryEnqueueResponse> {
    return this.client.email.enqueueTransactionalEmail(this.orgId, this.appId, idempotencyKey, request);
  }

  /**
   * Fetch one delivery state.
   */
  async get(deliveryId: string): Promise<EmailDeliveryStatusResponse> {
    return this.client.email.getEmailDelivery(this.orgId, this.appId, deliveryId);
  }

  /**
   * Fetch between 1 and 100 delivery states.
   */
  async statuses(deliveryIds: readonly string[]): Promise<EmailDeliveryStatusBatchResponse> {
    return this.client.email.getEmailDeliveryStatuses(this.orgId, this.appId, deliveryIds);
  }

  /**
   * Retry a terminally failed delivery.
   */
  async retry(deliveryId: string): Promise<EmailDeliveryStatusResponse> {
    return this.client.email.retryEmailDelivery(this.orgId, this.appId, deliveryId);
  }

  /**
   * Cancel a pending or failed delivery.
   */
  async cancel(deliveryId: string): Promise<EmailDeliveryStatusResponse> {
    return this.client.email.cancelEmailDelivery(this.orgId, this.appId, deliveryId);
  }
}

/**
 * Migration helpers bound to a specific app.
 */
export class ScopedMigrationClient {
  constructor(
    private readonly client: CopepodClient,
    readonly orgId: string,
    readonly appId: string,
  ) {}

  /**
   * List registered migrations for this app.
   */
  async list(): Promise<AppMigration[]> {
    return this.client.migrations.listMigrations(this.orgId, this.appId);
  }

  /**
   * Sync migration inputs for this app.
   */
  async sync(migrations: readonly MigrationInput[]): Promise<MigrationSyncResponse> {
    return this.client.migrations.syncMigrations(this.orgId, this.appId, migrations);
  }

  /**
   * Read and sync all `.sql` files from a directory for this app.
   */
  async syncDir(dir: string): Promise<MigrationSyncResponse> {
    return this.client.migrations.syncMigrationsDir(this.orgId, this.appId, dir);
  }
}

/**
 * Owner-audience helpers bound to an organization and application.
 */
export class ScopedOwnerAudienceClient {
  constructor(
    private readonly client: CopepodClient,
    readonly orgId: string,
    readonly appId: string,
  ) {}

  /**
   * Create or update an owner's audience (API key).
   */
  async put(ownerUserId: string, req: PutOwnerAudience): Promise<OwnerAudience> {
    return this.client.ownerAudience.putOwnerAudience(this.orgId, this.appId, ownerUserId, req);
  }

  /**
   * The reader sign-up (API key).
   */
  async createSubscriber(ownerUserId: string, req: CreateOwnerSubscriber): Promise<OwnerAccepted> {
    return this.client.ownerAudience.createOwnerSubscriber(this.orgId, this.appId, ownerUserId, req);
  }

  /**
   * Create a draft issue (API key).
   */
  async createIssue(ownerUserId: string, req: CreateOwnerIssue): Promise<OwnerIssue> {
    return this.client.ownerAudience.createOwnerIssue(this.orgId, this.appId, ownerUserId, req);
  }

  /**
   * Test-send an issue to the owner's verified email (API key).
   */
  async testIssue(ownerUserId: string, issueId: string, to: string): Promise<OwnerAccepted> {
    return this.client.ownerAudience.testOwnerIssue(this.orgId, this.appId, ownerUserId, issueId, to);
  }

  /**
   * Send an issue to the owner's subscribers (API key).
   */
  async sendIssue(ownerUserId: string, issueId: string): Promise<OwnerAccepted> {
    return this.client.ownerAudience.sendOwnerIssue(this.orgId, this.appId, ownerUserId, issueId);
  }

  /**
   * The signed-in owner's own audience (bearer).
   */
  async me(collection: string): Promise<OwnerAudience> {
    return this.client.ownerAudience.meAudience(this.orgId, this.appId, collection);
  }

  /**
   * The signed-in owner's subscribers (bearer).
   */
  async meSubscribers(collection: string, q: SubscriberQuery): Promise<OwnerPage<OwnerSubscriber>> {
    return this.client.ownerAudience.meAudienceSubscribers(this.orgId, this.appId, collection, q);
  }

  /**
   * The filtered subscribers as CSV (bearer).
   */
  async meSubscribersCsv(collection: string, q: SubscriberQuery): Promise<string> {
    return this.client.ownerAudience.meAudienceSubscribersCsv(this.orgId, this.appId, collection, q);
  }

  /**
   * Erase one subscriber (bearer).
   */
  async meDeleteSubscriber(collection: string, id: string): Promise<void> {
    return this.client.ownerAudience.meDeleteAudienceSubscriber(this.orgId, this.appId, collection, id);
  }

  /**
   * The signed-in owner's issues (bearer).
   */
  async meIssues(collection: string, limit: number, offset: number): Promise<OwnerPage<OwnerIssue>> {
    return this.client.ownerAudience.meAudienceIssues(this.orgId, this.appId, collection, limit, offset);
  }
}

/**
 * Record helpers bound to a specific collection.
 */
export class ScopedRecordCollectionClient {
  constructor(
    private readonly client: CopepodClient,
    readonly orgId: string,
    readonly appId: string,
    readonly collection: string,
  ) {}

  /**
   * Start building a query for this collection.
   */
  query<T = JsonValue>(): RecordQueryBuilder<T> {
    return this.client.records.records<T>(this.orgId, this.appId, this.collection);
  }

  /**
   * Create a new record in this collection.
   */
  async create(body: object): Promise<JsonValue> {
    return this.client.records.createRecord(this.orgId, this.appId, this.collection, body);
  }

  /**
   * Update an existing record in this collection.
   */
  async update(recordId: string, body: object): Promise<JsonValue> {
    return this.client.records.updateRecord(this.orgId, this.appId, this.collection, recordId, body);
  }

  /**
   * Delete a record from this collection.
   */
  async delete(recordId: string): Promise<void> {
    return this.client.records.deleteRecord(this.orgId, this.appId, this.collection, recordId);
  }
}

/**
 * Trust and safety helpers bound to an application. Each method calls the
 * `CopepodClient` method of the same name; see there for auth and errors.
 */
export class ScopedTrustClient {
  constructor(
    private readonly client: CopepodClient,
    readonly orgId: string,
    readonly appId: string,
  ) {}

  /**
   * See `trust.moderate` (API key).
   */
  async moderate(request: ModerateRequest): Promise<ModerateResponse> {
    return this.client.trust.moderate(this.orgId, this.appId, request);
  }

  /**
   * See `trust.moderateAsUser` (app-user bearer).
   */
  async moderateAsUser(collection: string, request: ModerateRequest): Promise<ModerateResponse> {
    return this.client.trust.moderateAsUser(this.orgId, this.appId, collection, request);
  }

  /**
   * See `trust.recordModerationOutcome` (API key).
   */
  async recordModerationOutcome(decisionId: string, request: ModerationOutcomeRequest): Promise<ModerationOutcomeResponse> {
    return this.client.trust.recordModerationOutcome(this.orgId, this.appId, decisionId, request);
  }

  /**
   * See `trust.submitContentReport` (API key).
   */
  async submitContentReport(request: ContentReportRequest): Promise<ContentReportReceipt> {
    return this.client.trust.submitContentReport(this.orgId, this.appId, request);
  }

  /**
   * See `trust.listTrustActions` (API key).
   */
  async listTrustActions(after: number | null, limit: number): Promise<TrustActionPage> {
    return this.client.trust.listTrustActions(this.orgId, this.appId, after, limit);
  }

  /**
   * See `trust.recordAbuseSignal` (API key).
   */
  async recordAbuseSignal(request: AbuseSignalRequest): Promise<AbuseSignalReceipt> {
    return this.client.trust.recordAbuseSignal(this.orgId, this.appId, request);
  }

  /**
   * See `trust.myRestrictions` (app-user bearer).
   */
  async myRestrictions(collection: string): Promise<MyRestrictions> {
    return this.client.trust.myRestrictions(this.orgId, this.appId, collection);
  }

  /**
   * See `trustAdmin.listReviewQueue` (org admin).
   */
  async listReviewQueue(q: ReviewQueueQuery): Promise<ReviewQueuePage> {
    return this.client.trustAdmin.listReviewQueue(this.orgId, this.appId, q);
  }

  /**
   * See `trustAdmin.resolveReviewItem` (org admin).
   */
  async resolveReviewItem(itemId: string, request: ResolveReviewRequest): Promise<ResolveReviewResponse> {
    return this.client.trustAdmin.resolveReviewItem(this.orgId, this.appId, itemId, request);
  }

  /**
   * See `trustAdmin.listTrustDecisions` (org admin).
   */
  async listTrustDecisions(q: TrustDecisionQuery): Promise<TrustDecisionPage> {
    return this.client.trustAdmin.listTrustDecisions(this.orgId, this.appId, q);
  }

  /**
   * See `trustAdmin.markDecisionWrong` (org admin).
   */
  async markDecisionWrong(decisionId: string, request: WrongDecisionRequest): Promise<WrongDecisionResponse> {
    return this.client.trustAdmin.markDecisionWrong(this.orgId, this.appId, decisionId, request);
  }

  /**
   * See `trustAdmin.listContentReports` (org admin).
   */
  async listContentReports(q: ContentReportQuery): Promise<ContentReportPage> {
    return this.client.trustAdmin.listContentReports(this.orgId, this.appId, q);
  }

  /**
   * See `trustAdmin.getAppUserTrust` (org admin).
   */
  async getAppUserTrust(userId: string): Promise<AppUserTrust> {
    return this.client.trustAdmin.getAppUserTrust(this.orgId, this.appId, userId);
  }

  /**
   * See `trustAdmin.listFlaggedAppUsers` (org admin).
   */
  async listFlaggedAppUsers(): Promise<FlaggedAppUsers> {
    return this.client.trustAdmin.listFlaggedAppUsers(this.orgId, this.appId);
  }

  /**
   * See `trustAdmin.liftAppUserRestriction` (org admin).
   */
  async liftAppUserRestriction(userId: string, scope: RestrictionScope): Promise<void> {
    return this.client.trustAdmin.liftAppUserRestriction(this.orgId, this.appId, userId, scope);
  }

  /**
   * See `trustAdmin.suspendAppUser` (org admin).
   */
  async suspendAppUser(userId: string, reason: string): Promise<SuspensionState> {
    return this.client.trustAdmin.suspendAppUser(this.orgId, this.appId, userId, reason);
  }

  /**
   * See `trustAdmin.unsuspendAppUser` (org admin).
   */
  async unsuspendAppUser(userId: string): Promise<SuspensionState> {
    return this.client.trustAdmin.unsuspendAppUser(this.orgId, this.appId, userId);
  }
}
