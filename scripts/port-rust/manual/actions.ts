// The server names an action's key `action_key` and its group `handler_group`; the older names are filled in.
// @method listActions
  async listActions(): Promise<ActionEntry[]> {
    const actions = await this.c.get<ActionEntry[]>('api/platform/actions');
    return actions.map((a) => ({ ...a, key: a.key ?? a.action_key ?? '', group: a.group ?? a.handler_group ?? null }));
  }
