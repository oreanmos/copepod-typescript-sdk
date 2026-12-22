// Generated from copepod-rust-sdk src/api/jobs.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/jobs.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import type { JsonValue } from '../core/json.js';
import { pageOf } from '../core/list.js';
import { seg } from '../core/path.js';
import type { Job, ListResult } from '../models/index.js';

export class JobsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List jobs for an app.
   */
  async listJobs(appId: string): Promise<ListResult<Job>> {
    return pageOf(await this.c.get(`api/platform/apps/${seg('app_id', appId)}/jobs`));
  }

  /**
   * Create a job.
   */
  async createJob(appId: string, body: object): Promise<Job> {
    return this.c.post(`api/platform/apps/${seg('app_id', appId)}/jobs`, body);
  }

  /**
   * Get a specific job.
   */
  async getJob(appId: string, jobId: string): Promise<Job> {
    return this.c.get(`api/platform/apps/${seg('app_id', appId)}/jobs/${seg('job_id', jobId)}`);
  }

  /**
   * Retry a failed job.
   */
  async retryJob(appId: string, jobId: string): Promise<JsonValue> {
    return this.c.post(`api/platform/apps/${seg('app_id', appId)}/jobs/${seg('job_id', jobId)}/retry`, {  });
  }

  /**
   * Cancel a pending or running job.
   */
  async cancelJob(appId: string, jobId: string): Promise<JsonValue> {
    return this.c.post(`api/platform/apps/${seg('app_id', appId)}/jobs/${seg('job_id', jobId)}/cancel`, {  });
  }
}
