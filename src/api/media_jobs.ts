// Generated from copepod-rust-sdk src/api/media_jobs.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/media_jobs.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { pageOf } from '../core/list.js';
import { seg } from '../core/path.js';
import type { ListResult, MediaJob } from '../models/index.js';

export class MediaJobsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List media jobs for an app.
   */
  async listMediaJobs(appId: string): Promise<ListResult<MediaJob>> {
    return pageOf(await this.c.get(`api/platform/apps/${seg('app_id', appId)}/media/jobs`));
  }

  /**
   * Create a media processing job.
   */
  async createMediaJob(appId: string, body: object): Promise<MediaJob> {
    return this.c.post(`api/platform/apps/${seg('app_id', appId)}/media/jobs`, body);
  }

  /**
   * Get a specific media job.
   */
  async getMediaJob(appId: string, jobId: string): Promise<MediaJob> {
    return this.c.get(`api/platform/apps/${seg('app_id', appId)}/media/jobs/${seg('job_id', jobId)}`);
  }
}
