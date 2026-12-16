// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

export interface SupportMacro {
  id: string;
  org_id: string;
  name: string;
  body: string;
  created: string;
  updated: string;
}

export interface SupportMacroCreate {
  name: string;
  body: string;
}

export interface SupportMacroUpdate {
  name?: string | null;
  body?: string | null;
}
