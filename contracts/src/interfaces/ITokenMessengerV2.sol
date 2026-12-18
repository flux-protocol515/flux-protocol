// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

/// Circle CCTP V2 TokenMessengerV2 interface.
interface ITokenMessengerV2 {
    function depositForBurn(
        uint256 amount,
        uint32 destinationDomain,
        bytes32 mintRecipient,
        address burnToken,
        bytes32 destinationCaller,
        uint256 maxFee,
        uint32 minFinalityThreshold
    ) external;
}
