// Generated from copepod-rust-sdk src/api/cluster.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/cluster.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { CopepodError } from '../core/errors.js';
import { seg } from '../core/path.js';
import type { AddRaftLearnerRequest, CreateShardGroupRequest, CreateShardRequest, MoveShardRequest, MoveShardResponse, PromoteRaftLearnerRequest, RaftMembershipResponse, RebalanceExecutionResponse, RemoveRaftMemberRequest, ShardGroup, ShardMoveJob, ShardMovePage, ShardResponse } from '../models/index.js';

function nodeInt(nodeId: number): number {
  if (!Number.isSafeInteger(nodeId) || nodeId < 0) throw CopepodError.invalidArgument('node_id must be a non-negative integer');
  return nodeId;
}
// A single node makes the moves at once and sends `executed`; a cluster queues them and sends `accepted`.

export class ClusterApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Get a leader-confirmed view of the control-plane Raft membership.
   */
  async getRaftMembership(): Promise<RaftMembershipResponse> {
    return this.c.get('api/platform/cluster/raft/membership');
  }

  /**
   * Add a node as a non-voting control-plane Raft learner.
   *
   * Use the membership log index from an immediately preceding
   * `Self::get_raft_membership` call. Promotion is a separate operation.
   */
  async addRaftLearner(body: AddRaftLearnerRequest): Promise<RaftMembershipResponse> {
    return this.c.post('api/platform/cluster/raft/learners', body);
  }

  /**
   * Promote a caught-up control-plane Raft learner to voter.
   *
   * The server rejects stale membership indexes and learners whose matched
   * index has not reached the leader's applied index.
   */
  async promoteRaftLearner(nodeId: number, body: PromoteRaftLearnerRequest): Promise<RaftMembershipResponse> {
    return this.c.post(`api/platform/cluster/raft/learners/${nodeInt(nodeId)}/promote`, body);
  }

  /**
   * Remove a non-leader control-plane Raft member through joint consensus.
   *
   * Build the request with `RemoveRaftMemberRequest::confirmed` for the
   * normal replacement-first workflow. The incident-only two-voter helper
   * must be followed immediately by adding and promoting a replacement.
   */
  async removeRaftMember(nodeId: number, body: RemoveRaftMemberRequest): Promise<RaftMembershipResponse> {
    return this.c.post(`api/platform/cluster/raft/members/${nodeInt(nodeId)}/remove`, body);
  }

  /**
   * List all shard groups in the cluster.
   */
  async listShardGroups(): Promise<ShardGroup[]> {
    return this.c.get('api/platform/cluster/shard-groups');
  }

  /**
   * Create a new shard group.
   */
  async createShardGroup(body: CreateShardGroupRequest): Promise<ShardGroup> {
    return this.c.post('api/platform/cluster/shard-groups', body);
  }

  /**
   * Get a shard group by ID.
   */
  async getShardGroup(id: string): Promise<ShardGroup> {
    return this.c.get(`api/platform/cluster/shard-groups/${seg('id', id)}`);
  }

  /**
   * Delete a shard group.
   */
  async deleteShardGroup(id: string): Promise<void> {
    return this.c.delete(`api/platform/cluster/shard-groups/${seg('id', id)}`);
  }

  /**
   * Move a shard with an optimistic-concurrency assignment epoch.
   *
   * Set `expected_assignment_epoch` from the latest shard response to make
   * stale and ABA cutovers fail with HTTP 409 instead of changing routing.
   */
  async moveShard(shardId: string, body: MoveShardRequest): Promise<MoveShardResponse> {
    return this.c.post(`api/platform/cluster/shards/${seg('shard_id', shardId)}/move`, body);
  }

  /**
   * Compatibility alias for `Self::move_shard`.
   */
  async moveShardChecked(shardId: string, body: MoveShardRequest): Promise<MoveShardResponse> {
    return this.moveShard(shardId, body);
  }

  /**
   * List a bounded page of durable shard move jobs.
   */
  async listShardMoves(limit: number, offset: number): Promise<ShardMovePage> {
    return this.c.get(`api/platform/cluster/moves?limit=${Math.min(100, Math.max(1, Math.trunc(limit)))}&offset=${Math.max(0, Math.trunc(offset))}`);
  }

  /**
   * Get a durable shard move job by ID.
   */
  async getShardMove(moveId: string): Promise<ShardMoveJob> {
    return this.c.get(`api/platform/cluster/moves/${seg('move_id', moveId)}`);
  }

  /**
   * Wake the coordinator for a non-terminal shard move.
   */
  async resumeShardMove(moveId: string): Promise<ShardMoveJob> {
    return this.c.post(`api/platform/cluster/moves/${seg('move_id', moveId)}/resume`, {  });
  }

  /**
   * Cancel a move before target installation starts.
   */
  async cancelShardMove(moveId: string): Promise<ShardMoveJob> {
    return this.c.post(`api/platform/cluster/moves/${seg('move_id', moveId)}/cancel`, {  });
  }

  /**
   * Queue the current Raft rebalance suggestions as independent jobs.
   */
  async executeRebalance(): Promise<RebalanceExecutionResponse> {
    const raw = await this.c.post<Partial<RebalanceExecutionResponse> & { executed?: number; message: string }>('api/platform/cluster/rebalance/execute', {});
    return { ...raw, accepted: raw.accepted ?? raw.executed ?? 0, move_ids: raw.move_ids ?? [], skipped: raw.skipped ?? [] };
  }

  /**
   * Manually create/register a shard.
   */
  async createShard(body: CreateShardRequest): Promise<ShardResponse> {
    return this.c.post('api/platform/cluster/shards', body);
  }
}
