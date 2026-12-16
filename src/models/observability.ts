// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

export interface ErrorGroup {
  id: string;
  app_id: string;
  fingerprint: string;
  message: string;
  first_seen: string;
  last_seen: string;
  count: number;
  status: string;
  metadata?: string | null;
}

export interface Alert {
  id: string;
  app_id: string;
  name: string;
  condition?: string | null;
  channels?: string | null;
  enabled: boolean;
  created: string;
  updated: string;
}

export interface AlertCreate {
  name: string;
  condition?: string | null;
  channels?: string | null;
}

export interface AlertUpdate {
  name?: string | null;
  condition?: string | null;
  channels?: string | null;
  enabled?: boolean | null;
}
