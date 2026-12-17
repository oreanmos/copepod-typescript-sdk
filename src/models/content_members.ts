// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

/**
 * What a person may do with an app's content. Neither role may manage types or settings.
 */
export type ContentMemberRole =
  | "writer" | "publisher" | (string & {});

/**
 * A person who writes for one app's content.
 */
export interface ContentMember {
  user_id: string;
  email: string;
  name: string;
  role: ContentMemberRole;
  /**
   * When the person was added.
   */
  since: string;
}

/**
 * An invitation that has not been accepted yet. The token only travels by email.
 */
export interface ContentInvite {
  id: string;
  email: string;
  role: ContentMemberRole;
  /**
   * After this time the invitation no longer works.
   */
  expires: string;
}

/**
 * The answer of `list_content_members`.
 */
export interface ContentMemberList {
  items: ContentMember[];
  /**
   * Invitations still waiting.
   */
  invites: ContentInvite[];
}

/**
 * What an accepted invitation made the person.
 */
export interface ContentInviteAccepted {
  org_id: string;
  app_id: string;
  role: ContentMemberRole;
}

/**
 * An app whose content the signed-in person writes for.
 */
export interface ContentApp {
  org_id: string;
  org_name: string;
  app_id: string;
  app_name: string;
  role: ContentMemberRole;
}

/**
 * Where an entry stands in review.
 */
export interface ContentReview {
  /**
   * `submitted` while a writer waits for a publisher, `sent_back` after a publisher returned
   * the draft.
   */
  state: string;
  /**
   * The note of the last submit or send back.
   */
  note?: string | null;
  /**
   * Who wrote that note.
   */
  by_name?: string | null;
  at?: string | null;
}
