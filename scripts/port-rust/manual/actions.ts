// The server serves `.../action-matrix` (router/operations.rs); the Rust SDK's
// `.../actions/matrix` answers 404. The Dart SDK uses action-matrix too.
// @method getActionMatrix
  async getActionMatrix(orgId: string, appId: string): Promise<JsonValue> {
    return this.c.get(`${appBase(orgId, appId)}/action-matrix`);
  }
// @method updateActionMatrix
  async updateActionMatrix(orgId: string, appId: string, actionKey: string, body: object): Promise<JsonValue> {
    return this.c.put(`${appBase(orgId, appId)}/action-matrix/${seg('action_key', actionKey)}`, body);
  }
