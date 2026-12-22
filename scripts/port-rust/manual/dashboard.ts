// The server sends `disk` with sizes named `*_bytes`; the Rust SDK's names are filled in.
// @method getResources
  async getResources(): Promise<ResourceInfo> {
    const raw = await this.c.get<Omit<ResourceInfo, 'disk'> & { disk?: { path: string; total_bytes: number; used_bytes: number; available_bytes: number }[] }>('api/platform/dashboard/resources');
    return { ...raw, disk: (raw.disk ?? []).map((d) => ({ ...d, total: d.total_bytes, used: d.used_bytes, available: d.available_bytes })) };
  }
