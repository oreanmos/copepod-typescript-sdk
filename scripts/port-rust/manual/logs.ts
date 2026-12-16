// @method cleanupLogs
  /** Delete log entries older than `days` (`DELETE logs/cleanup?days=`, as the server routes it). */
  async cleanupLogs(days: number): Promise<JsonValue> {
    return this.c.json({ method: 'DELETE', path: 'api/platform/logs/cleanup', query: { days: String(days) } });
  }
