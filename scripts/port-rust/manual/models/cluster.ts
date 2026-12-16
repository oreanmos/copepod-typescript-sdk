// @append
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
