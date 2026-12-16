// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

export interface Queue {
  id: string;
  app_id: string;
  name: string;
  config?: string | null;
  created: string;
}

export interface QueueCreate {
  name: string;
  config?: string | null;
}

export interface Job {
  id: string;
  app_id: string;
  queue_id?: string | null;
  job_type: string;
  payload?: string | null;
  status: string;
  attempts: number;
  max_attempts: number;
  run_at?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  error?: string | null;
  created: string;
}

export interface JobCreate {
  job_type: string;
  queue_id?: string | null;
  payload?: string | null;
  max_attempts?: number | null;
  run_at?: string | null;
}

export interface Schedule {
  id: string;
  app_id: string;
  name: string;
  cron_expression: string;
  job_type: string;
  job_payload?: string | null;
  enabled: boolean;
  last_run?: string | null;
  next_run?: string | null;
  created: string;
  updated: string;
}

export interface ScheduleCreate {
  name: string;
  cron_expression: string;
  job_type: string;
  job_payload?: string | null;
}

export interface ScheduleUpdate {
  name?: string | null;
  cron_expression?: string | null;
  job_type?: string | null;
  job_payload?: string | null;
  enabled?: boolean | null;
}
