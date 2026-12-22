// Generated from copepod-rust-sdk src/api/queues.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/queues.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { pageOf } from '../core/list.js';
import { seg } from '../core/path.js';
import type { ListResult, Queue } from '../models/index.js';

export class QueuesApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List queues for an app.
   */
  async listQueues(appId: string): Promise<ListResult<Queue>> {
    return pageOf(await this.c.get(`api/platform/apps/${seg('app_id', appId)}/queues`));
  }

  /**
   * Create a queue.
   */
  async createQueue(appId: string, body: object): Promise<Queue> {
    return this.c.post(`api/platform/apps/${seg('app_id', appId)}/queues`, body);
  }

  /**
   * Delete a queue.
   */
  async deleteQueue(appId: string, queueId: string): Promise<void> {
    return this.c.delete(`api/platform/apps/${seg('app_id', appId)}/queues/${seg('queue_id', queueId)}`);
  }
}
