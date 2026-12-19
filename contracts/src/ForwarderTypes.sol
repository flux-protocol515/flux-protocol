// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {IERC20} from "./interfaces/IERC20.sol";
import {IPathMessenger} from "./interfaces/IPathMessenger.sol";
import {ISwapRouter} from "./interfaces/ISwapRouter.sol";

/// Contracts every forwarder of one factory uses. Fixed when the factory is deployed.
struct Route {
    IERC20 usdc;
    IERC20 usdg;
    ISwapRouter swapRouter;
    uint24 poolFee;
    IPathMessenger path;
    /// PATH's own id for Robinhood Chain (not its EIP-155 chain id).
    uint16 pathChainId;
}

/// Terms of one transfer. The forwarder address commits to every field.
struct Transfer {
    /// Receives USDG on Robinhood Chain.
    address recipient;
    /// Receives USDC on this chain if the transfer is never forwarded.
    address refundRecipient;
    uint256 refundAfter;
    /// Least USDG the swap may return after the keeper fee is taken, before the PATH delivery fee.
    uint256 minOutput;
    /// Paid to `feeRecipient` before the swap, in the token that arrives here. Covers the gas of forwarding.
    uint256 keeperFee;
    address feeRecipient;
    bytes32 transferId;
}
