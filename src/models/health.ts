// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

/**
 * Response from the leader-fenced serving health endpoint.
 */
export interface ServingHealthResponse {
  status: string;
}
