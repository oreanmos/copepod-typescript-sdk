// Generated from copepod-rust-sdk src/api/schedules.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/schedules.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { pageOf } from '../core/list.js';
import { seg } from '../core/path.js';
import type { ListResult, Schedule } from '../models/index.js';

export class SchedulesApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List schedules for an app.
   */
  async listSchedules(appId: string): Promise<ListResult<Schedule>> {
    return pageOf(await this.c.get(`api/platform/apps/${seg('app_id', appId)}/schedules`));
  }

  /**
   * Create a schedule.
   */
  async createSchedule(appId: string, body: object): Promise<Schedule> {
    return this.c.post(`api/platform/apps/${seg('app_id', appId)}/schedules`, body);
  }

  /**
   * Update a schedule.
   */
  async updateSchedule(appId: string, scheduleId: string, body: object): Promise<Schedule> {
    return this.c.patch(`api/platform/apps/${seg('app_id', appId)}/schedules/${seg('schedule_id', scheduleId)}`, body);
  }

  /**
   * Delete a schedule.
   */
  async deleteSchedule(appId: string, scheduleId: string): Promise<void> {
    return this.c.delete(`api/platform/apps/${seg('app_id', appId)}/schedules/${seg('schedule_id', scheduleId)}`);
  }
}
