// @method recoverInstanceOwner
  async recoverInstanceOwner(recoveryToken: string, request: RecoverInstanceOwnerRequest): Promise<RecoverInstanceOwnerResponse> {
    return this.c.json({
      method: 'POST',
      path: 'api/platform/auth/admin-recovery',
      auth: 'none',
      headers: { 'x-copepod-admin-recovery-token': recoveryToken },
      json: request,
    });
  }
