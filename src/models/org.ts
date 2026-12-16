// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

/**
 * An organization.
 */
export interface Org {
  id: string;
  name: string;
  slug?: string | null;
  created: string;
  updated: string;
}

/**
 * A member of an organization.
 */
export interface OrgMember {
  user_id: string;
  email?: string | null;
  name?: string | null;
  role: string;
  created: string;
}
