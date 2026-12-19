// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {IERC20} from "./interfaces/IERC20.sol";
import {ISwapRouter} from "./interfaces/ISwapRouter.sol";
import {ITokenMessengerV2} from "./interfaces/ITokenMessengerV2.sol";

/// Contracts every reverse forwarder of one factory uses. Fixed when the factory is deployed.
struct ReverseRoute {
    IERC20 usdc;
    IERC20 usdg;
    ISwapRouter swapRouter;
    uint24 poolFee;
    ITokenMessengerV2 tokenMessenger;
    /// Circle CCTP domain for Sui (8).
    uint32 suiDomain;
}

/// Terms of one reverse transfer (Robinhood -> Sui). The forwarder address commits to every field.
struct ReverseTransfer {
    /// 32-byte Sui address that receives USDC.
    bytes32 suiRecipient;
    /// Receives USDG on this chain if the transfer is never forwarded.
    address refundRecipient;
    uint256 refundAfter;
    /// Least USDC the swap may return after the keeper fee is taken.
    uint256 minOutput;
    /// Paid to `feeRecipient` before the swap, in the token that arrives here. Covers the gas of forwarding.
    uint256 keeperFee;
    address feeRecipient;
    bytes32 transferId;
}
