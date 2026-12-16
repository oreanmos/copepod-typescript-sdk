// @method promoteRaftLearner
  async promoteRaftLearner(nodeId: number, body: PromoteRaftLearnerRequest): Promise<RaftMembershipResponse> {
    return this.c.post(`api/platform/cluster/raft/learners/${nodeInt(nodeId)}/promote`, body);
  }
// @method removeRaftMember
  async removeRaftMember(nodeId: number, body: RemoveRaftMemberRequest): Promise<RaftMembershipResponse> {
    return this.c.post(`api/platform/cluster/raft/members/${nodeInt(nodeId)}/remove`, body);
  }
// @method moveShardChecked
  async moveShardChecked(shardId: string, body: MoveShardRequest): Promise<MoveShardResponse> {
    return this.moveShard(shardId, body);
  }
// @method listShardMoves
  async listShardMoves(limit: number, offset: number): Promise<ShardMovePage> {
    return this.c.get(`api/platform/cluster/moves?limit=${Math.min(100, Math.max(1, Math.trunc(limit)))}&offset=${Math.max(0, Math.trunc(offset))}`);
  }
// @imports
import { CopepodError } from '../core/errors.js';
// @top
function nodeInt(nodeId: number): number {
  if (!Number.isSafeInteger(nodeId) || nodeId < 0) throw CopepodError.invalidArgument('node_id must be a non-negative integer');
  return nodeId;
}
