// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { JsonObject, JsonValue } from '../core/json.js';
/**
 * A support ticket.
 */
export interface Ticket {
  id: string;
  ticket_number?: string;
  app_id?: string;
  app_name?: string | null;
  app_slug?: string | null;
  org_id?: string;
  /**
   * A support ticket has it as `created_by` on the wire.
   */
  user_id?: string;
  user_email?: string;
  user_name?: string;
  subject: string;
  description?: string;
  category?: string;
  status?: string;
  priority?: string;
  error_code?: string | null;
  error_message?: string | null;
  error_details?: string | null;
  error_url?: string | null;
  user_agent?: string | null;
  context?: JsonValue;
  /**
   * A support ticket has it as `assigned_to` on the wire.
   */
  assigned_to_id?: string | null;
  assigned_to_name?: string | null;
  internal_notes?: string | null;
  first_response_at?: string | null;
  resolved_at?: string | null;
  closed_at?: string | null;
  comment_count?: number;
  last_comment_at?: string | null;
  created?: string;
  updated?: string;
}

/**
 * Request body to create a ticket.
 */
export interface TicketCreate {
  id?: string | null;
  subject: string;
  description: string;
  category?: string;
  priority?: string;
  error_code?: string | null;
  error_message?: string | null;
  error_details?: string | null;
  error_url?: string | null;
  user_agent?: string | null;
  context?: JsonValue;
}

/**
 * Request body to update a ticket.
 */
export interface TicketUpdate {
  status?: string | null;
  priority?: string | null;
  category?: string | null;
  assigned_to_id?: string | null;
  assigned_to_name?: string | null;
  internal_notes?: string | null;
}

/**
 * A comment on a ticket.
 */
export interface TicketComment {
  id: string;
  ticket_id?: string;
  /**
   * On a support ticket it is `author_id` on the wire.
   */
  user_id?: string;
  user_name?: string;
  content?: string;
  is_from_support?: boolean;
  is_internal?: boolean;
  created?: string;
}

/**
 * A support ticket and its comments.
 */
export interface SupportTicketDetail {
  ticket: Ticket;
  comments?: TicketComment[];
}

/**
 * Request body to create a ticket comment.
 */
export interface TicketCommentCreate {
  content: string;
  is_from_support?: boolean;
  is_internal?: boolean;
}

/**
 * An attachment on a ticket.
 */
export interface TicketAttachment {
  id: string;
  ticket_id?: string | null;
  comment_id?: string | null;
  file_name: string;
  stored_key: string;
  content_type: string;
  file_size: number;
  uploaded_by: string;
  created: string;
}

/**
 * Aggregate ticket statistics.
 */
export interface TicketStats {
  total: number;
  open: number;
  in_progress: number;
  awaiting_user: number;
  awaiting_support: number;
  resolved: number;
  closed: number;
  avg_resolution_hours: number;
}

/**
 * Query parameters for listing tickets.
 */
export interface TicketListQuery {
  page?: number | null;
  per_page?: number | null;
  app_id?: string | null;
  org_id?: string | null;
  user_id?: string | null;
  status?: string | null;
  priority?: string | null;
  category?: string | null;
  search?: string | null;
  assigned_to_id?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  sort?: string | null;
}
