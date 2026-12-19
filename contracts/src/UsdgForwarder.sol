// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {Route, Transfer} from "./ForwarderTypes.sol";
import {IERC20} from "./interfaces/IERC20.sol";
import {IPathMessenger} from "./interfaces/IPathMessenger.sol";
import {ISwapRouter} from "./interfaces/ISwapRouter.sol";

/// @title UsdgForwarder
/// @notice One-use forwarding address for a single FLUX transfer. Leg 1 delivers USDC here;
/// anyone may then swap it to USDG and send it through Paxos PATH, but ONLY to the recipient and
/// for at least the minimum output fixed at deployment. If nobody forwards before `refundAfter`,
/// anyone may return the USDC to the fixed refund address. There is no owner and no other way
/// to move funds. Once forwarded, a PATH send cannot be reversed.
///
/// The fee goes to an address fixed in the terms, not to the caller. Paying the caller would let
/// bots copy the keeper's transaction and take the fee after FLUX already paid for the mint.
contract UsdgForwarder {
    /// PATH feature bit: Paxos submits the mint and deducts its flat fee from the delivered USDG.
    uint64 private constant AUTO_DELIVERY = 1;

    IERC20 public immutable usdc;
    IERC20 public immutable usdg;
    ISwapRouter public immutable swapRouter;
    uint24 public immutable poolFee;
    IPathMessenger public immutable path;
    uint16 public immutable pathChainId;
    address public immutable recipient;
    address public immutable refundRecipient;
    uint256 public immutable refundAfter;
    uint256 public immutable minOutput;
    uint256 public immutable keeperFee;
    address public immutable feeRecipient;

    event Forwarded(uint256 usdcIn, uint256 usdgOut, address indexed recipient);
    event Refunded(uint256 amount, address indexed refundRecipient);

    error NothingToMove();
    error FeeExceedsAmount();
    error RefundNotOpen();
    error TokenCallFailed();

    constructor(Route memory route, Transfer memory t) {
        usdc = route.usdc;
        usdg = route.usdg;
        swapRouter = route.swapRouter;
        poolFee = route.poolFee;
        path = route.path;
        pathChainId = route.pathChainId;
        recipient = t.recipient;
        refundRecipient = t.refundRecipient;
        refundAfter = t.refundAfter;
        minOutput = t.minOutput;
        keeperFee = t.keeperFee;
        feeRecipient = t.feeRecipient;
    }

    /// @notice Pays the fixed keeper fee, swaps the rest of the USDC to USDG and sends it to `recipient` on Robinhood Chain.
    function forward() external {
        uint256 amount = usdc.balanceOf(address(this));
        if (amount == 0) revert NothingToMove();
        if (keeperFee >= amount) revert FeeExceedsAmount();
        if (keeperFee > 0 && !usdc.transfer(feeRecipient, keeperFee)) revert TokenCallFailed();
        uint256 received = _swap(amount - keeperFee);
        path.sendTo(address(usdg), received, pathChainId, bytes32(uint256(uint160(recipient))), AUTO_DELIVERY);
        emit Forwarded(amount, received, recipient);
    }

    /// @notice Returns the full USDC balance, without any fee, to `refundRecipient` once the refund window opens.
    function refund() external {
        if (block.timestamp < refundAfter) revert RefundNotOpen();
        uint256 amount = usdc.balanceOf(address(this));
        if (amount == 0) revert NothingToMove();
        if (!usdc.transfer(refundRecipient, amount)) revert TokenCallFailed();
        emit Refunded(amount, refundRecipient);
    }

    function _swap(uint256 amount) private returns (uint256) {
        if (!usdc.approve(address(swapRouter), amount)) revert TokenCallFailed();
        return swapRouter.exactInputSingle(
            ISwapRouter.ExactInputSingleParams({
                tokenIn: address(usdc),
                tokenOut: address(usdg),
                fee: poolFee,
                recipient: address(this),
                amountIn: amount,
                amountOutMinimum: minOutput,
                sqrtPriceLimitX96: 0
            })
        );
    }
}
