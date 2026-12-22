// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

/**
 * Role reported for a member of the control-plane Raft cluster.
 */
export type RaftMemberRole =
  | "leader" | "voter" | "learner";

/**
 * One member in the committed control-plane Raft membership.
 */
export interface RaftMemberInfo {
  /**
   * Stable Raft node ID.
   */
  node_id: number;
  /**
   * Raft RPC address in `host:port` form.
   */
  address: string;
  /**
   * Current membership role.
   */
  role: RaftMemberRole;
  /**
   * Last log index the leader reports replicated to this member.
   */
  matched_index?: number | null;
  /**
   * Whether the member has replicated through the leader's applied index.
   */
  caught_up: boolean;
}

/**
 * Leader-confirmed control-plane Raft membership and replication progress.
 */
export interface RaftMembershipResponse {
  /**
   * Log index containing the committed membership.
   */
  membership_log_index?: number | null;
  /**
   * Current leader node ID.
   */
  leader_node_id: number;
  /**
   * Last index applied by the leader state machine.
   */
  leader_last_applied_index?: number | null;
  /**
   * Whether the membership is still in joint consensus.
   */
  joint: boolean;
  /**
   * Voting members, including the leader.
   */
  voters: RaftMemberInfo[];
  /**
   * Non-voting learners.
   */
  learners: RaftMemberInfo[];
}

/**
 * Request to add a new non-voting Raft learner.
 */
export interface AddRaftLearnerRequest {
  /**
   * Stable node ID that is not already in membership.
   */
  node_id: number;
  /**
   * Raft RPC address in `host:port` form.
   */
  address: string;
  /**
   * Membership log index from the immediately preceding membership read.
   */
  expected_membership_log_index: number;
}

/**
 * Optimistic-concurrency precondition for learner promotion.
 */
export interface PromoteRaftLearnerRequest {
  /**
   * Membership log index from the immediately preceding membership read.
   */
  expected_membership_log_index: number;
}

/**
 * Preconditions and destructive confirmation for removing a Raft member.
 */
export interface RemoveRaftMemberRequest {
  /**
   * Membership log index from the immediately preceding membership read.
   */
  expected_membership_log_index: number;
  /**
   * Exact voter IDs from the immediately preceding membership read.
   */
  expected_voters: number[];
  /**
   * Permit an incident-only transition from three voters to two.
   */
  allow_temporary_two_voters?: boolean;
  /**
   * Exact destructive confirmation required by the server.
   */
  confirmation: string;
}

/**
 * A Raft shard group.
 */
export interface ShardGroup {
  id: string;
  name: string;
  group_number: number;
  replicas: number;
  leader_node_id?: number | null;
  status: string;
  labels?: Record<string, string>;
}

/**
 * Request to create a production Raft shard group.
 */
export interface CreateShardGroupRequest {
  name: string;
  group_number: number;
  replicas: number;
  labels?: Record<string, string>;
}

/**
 * Request an epoch-guarded shard assignment cutover.
 */
export interface MoveShardRequest {
  target_group_id: string;
  /**
   * Assignment epoch observed when the caller read the shard.
   *
   * The SDK always requires this value so stale and ABA cutovers are
   * rejected instead of silently overwriting a newer assignment.
   */
  expected_assignment_epoch: number;
}

/**
 * Durable shard move job returned when a move is queued or inspected.
 */
export interface ShardMoveJob {
  move_id: string;
  shard_id: string;
  /**
   * Legacy completed-response target identifier. Queued jobs expose the
   * stable numeric `target_group` while this field remains empty.
   */
  target_group_id: string;
  /**
   * Legacy completed-response epoch. Queued jobs use
   * `expected_assignment_epoch` until cutover completes.
   */
  assignment_epoch: number;
  source_group: number;
  target_group: number;
  expected_assignment_epoch: number;
  phase: string;
  status: string;
  message: string;
  snapshot_sha256?: string | null;
  snapshot_bytes?: number | null;
  source_barrier_log_index?: number | null;
  target_install_log_index?: number | null;
  started_at: string;
  updated_at: string;
  completed_at?: string | null;
  attempts?: number;
  last_error?: string | null;
}

/**
 * Backward-compatible name for the durable move response.
 */
export type MoveShardResponse =
  | ShardMoveJob;

export interface ShardMovePage {
  moves: ShardMoveJob[];
  limit: number;
  offset: number;
  next_offset?: number | null;
}

export interface RebalanceSkippedMove {
  shard_id: string;
  reason: string;
}

/**
 * What a rebalance did: a cluster queues the moves, a single node makes them at once.
 */
export interface RebalanceExecutionResponse {
  /**
   * Moves queued by a cluster, or made by a single node (`executed` on the wire).
   */
  accepted: number;
  move_ids?: string[];
  skipped?: RebalanceSkippedMove[];
  message: string;
}

/**
 * Request to manually register a shard database.
 */
export interface CreateShardRequest {
  app_id: string;
  shard_key: string;
  db_path?: string | null;
  shard_group_id?: string | null;
}

/**
 * Response for manual shard creation.
 */
export interface ShardResponse {
  id: string;
  app_id: string;
  shard_key: string;
  db_path: string;
  shard_group_id?: string | null;
  assignment_epoch: number;
  status: string;
}

/** The exact voter ids to use as a removal precondition. */
export function raftVoterIds(m: RaftMembershipResponse): number[] {
  return m.voters.map((v) => v.node_id);
}

/** The normal removal request for a learner or a voter with a replacement. */
export function removeRaftMemberConfirmed(nodeId: number, expectedMembershipLogIndex: number, expectedVoters: number[]): RemoveRaftMemberRequest {
  return {
    expected_membership_log_index: expectedMembershipLogIndex,
    expected_voters: expectedVoters,
    allow_temporary_two_voters: false,
    confirmation: `REMOVE RAFT NODE ${nodeId}`,
  };
}

/**
 * The incident-only request that temporarily leaves two voters. A two-voter cluster has no
 * failure tolerance: add and promote the replacement learner right after.
 */
export function removeRaftMemberTwoVoterRepair(nodeId: number, expectedMembershipLogIndex: number, expectedVoters: number[]): RemoveRaftMemberRequest {
  return {
    expected_membership_log_index: expectedMembershipLogIndex,
    expected_voters: expectedVoters,
    allow_temporary_two_voters: true,
    confirmation: `REMOVE RAFT VOTER ${nodeId} LEAVING TWO VOTERS`,
  };
}
