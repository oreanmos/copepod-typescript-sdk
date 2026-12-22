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
// The server names an action's key `action_key` and its group `handler_group`; the older names are filled in.
// @method listActions
  async listActions(): Promise<ActionEntry[]> {
    const actions = await this.c.get<ActionEntry[]>('api/platform/actions');
    return actions.map((a) => ({ ...a, key: a.key ?? a.action_key ?? '', group: a.group ?? a.handler_group ?? null }));
  }
