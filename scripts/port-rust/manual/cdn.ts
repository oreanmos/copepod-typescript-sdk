// The server sends the rules as `{ cdn }`, null until the first update.
// @method getCdnRules
  /** Get CDN rules for an app; null until the first {@link updateCdnRules}. */
  async getCdnRules(appId: string): Promise<CdnRule | null> {
    const answer = await this.c.get<{ cdn: CdnRule | null }>(`api/platform/apps/${seg('app_id', appId)}/cdn`);
    return answer.cdn;
  }
