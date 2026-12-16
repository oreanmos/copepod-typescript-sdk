// @method updatePlatformSettings
  /** Change instance settings; only the keys in `body` change. The server routes `PATCH` (the Rust SDK sends `PUT`). */
  async updatePlatformSettings(body: object): Promise<JsonValue> {
    return this.c.patch('api/platform/settings', body);
  }
