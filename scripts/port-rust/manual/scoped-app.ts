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
