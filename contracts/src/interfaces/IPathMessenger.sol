// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

/// Subset of the Paxos PATH messenger. `sendTo` burns from the caller; no approval is needed.
interface IPathMessenger {
    function sendTo(
        address burnToken,
        uint256 amount,
        uint16 destinationChainId,
        bytes32 destinationAddress,
        uint64 features
    ) external;
}
