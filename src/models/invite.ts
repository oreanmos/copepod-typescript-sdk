// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

export interface OrgInvite {
  id: string;
  org_id: string;
  email: string;
  role: string;
  invited_by: string;
  status: string;
  expires?: string | null;
  created: string;
}

export interface OrgInviteCreate {
  email: string;
  role: string;
}
