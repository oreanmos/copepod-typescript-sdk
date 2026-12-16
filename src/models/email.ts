// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

/**
 * Maximum number of delivery IDs accepted by the batch status endpoint.
 */
export const MAX_EMAIL_DELIVERY_STATUS_BATCH = 100;

/**
 * Lifecycle state of a queued transactional email delivery.
 */
export type EmailDeliveryState =
  | "pending" | "sending" | "sent" | "failed" | "cancelled";

/**
 * Request body for enqueuing a transactional email.
 */
export interface TransactionalEmailRequest {
  to: string;
  subject: string;
  body_html: string;
}

/**
 * Result returned after a transactional email has been durably enqueued.
 */
export interface EmailDeliveryEnqueueResponse {
  delivery_id: string;
  status: EmailDeliveryState;
  deduplicated: boolean;
}

/**
 * Public delivery state. Message content and recipient data are never exposed.
 */
export interface EmailDeliveryStatusResponse {
  delivery_id: string;
  status: EmailDeliveryState;
  attempts: number;
  created_at: string;
  updated_at: string;
  sent_at?: string | null;
  /**
   * Sanitized by the server and safe to show to application operators.
   */
  last_error?: string | null;
}

/**
 * Request body for fetching a bounded batch of delivery states.
 */
export interface EmailDeliveryStatusBatchRequest {
  delivery_ids: string[];
}

/**
 * Response for a bounded batch of delivery states.
 */
export interface EmailDeliveryStatusBatchResponse {
  deliveries: EmailDeliveryStatusResponse[];
}
