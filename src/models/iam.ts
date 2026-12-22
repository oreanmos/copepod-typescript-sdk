// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

export interface IamRole {
  id: string;
  org_id: string;
  name: string;
  description?: string | null;
  permissions?: string | null;
  created: string;
  updated: string;
}

export interface IamRoleCreate {
  name: string;
  description?: string | null;
  permissions: string[];
}

export interface IamRoleUpdate {
  name?: string | null;
  description?: string | null;
  permissions?: string[] | null;
}

export interface PolicyBinding {
  id: string;
  org_id: string;
  role_id: string;
  subject_type: string;
  subject_id: string;
  app_id?: string | null;
  created: string;
}

export interface PolicyBindingCreate {
  role_id: string;
  subject_type: string;
  subject_id: string;
  app_id?: string | null;
}

export interface ServiceAccount {
  id: string;
  org_id: string;
  name: string;
  description?: string | null;
  active: boolean;
  last_used?: string | null;
  created: string;
  updated: string;
}

/**
 * A new service account and its key. `api_key` is shown only here, once; `Debug` leaves it out.
 */
export interface ServiceAccountCreated {
  id: string;
  name: string;
  description?: string | null;
  api_key: string;
  created: string;
}

export interface ServiceAccountCreate {
  name: string;
  description?: string | null;
}
