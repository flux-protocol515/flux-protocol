// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {ReverseRoute, ReverseTransfer} from "./ReverseForwarderTypes.sol";
import {IERC20} from "./interfaces/IERC20.sol";
import {ISwapRouter} from "./interfaces/ISwapRouter.sol";
import {ITokenMessengerV2} from "./interfaces/ITokenMessengerV2.sol";

/// @title UsdcForwarder
/// @notice One-use forwarding address for a single Robinhood -> Sui FLUX transfer.
/// Leg 1 (Paxos PATH) delivers USDG here; anyone may then swap it to USDC and burn it
/// via Circle CCTP V2 to `suiRecipient` on Sui, for at least `minOutput`.
///
/// The fee goes to an address fixed in the terms, not to the caller. Paying the caller would let
/// bots copy the keeper's transaction and take the fee after FLUX already paid for the mint.
contract UsdcForwarder {
    uint32 private constant STANDARD_FINALITY_THRESHOLD = 2000;

    IERC20 public immutable usdc;
    IERC20 public immutable usdg;
    ISwapRouter public immutable swapRouter;
    uint24 public immutable poolFee;
    ITokenMessengerV2 public immutable tokenMessenger;
    uint32 public immutable suiDomain;
    bytes32 public immutable suiRecipient;
    address public immutable refundRecipient;
    uint256 public immutable refundAfter;
    uint256 public immutable minOutput;
    uint256 public immutable keeperFee;
    address public immutable feeRecipient;

    event Forwarded(uint256 usdgIn, uint256 usdcOut, bytes32 indexed suiRecipient);
    event Refunded(uint256 amount, address indexed refundRecipient);

    error NothingToMove();
    error FeeExceedsAmount();
    error RefundNotOpen();
    error TokenCallFailed();

    constructor(ReverseRoute memory route, ReverseTransfer memory t) {
        usdc = route.usdc;
        usdg = route.usdg;
        swapRouter = route.swapRouter;
        poolFee = route.poolFee;
        tokenMessenger = route.tokenMessenger;
        suiDomain = route.suiDomain;
        suiRecipient = t.suiRecipient;
        refundRecipient = t.refundRecipient;
        refundAfter = t.refundAfter;
        minOutput = t.minOutput;
        keeperFee = t.keeperFee;
        feeRecipient = t.feeRecipient;
    }

    /// @notice Pays the fixed keeper fee, swaps the rest of the USDG to USDC and burns it via CCTP V2 to `suiRecipient`.
    function forward() external {
        uint256 amount = usdg.balanceOf(address(this));
        if (amount == 0) revert NothingToMove();
        if (keeperFee >= amount) revert FeeExceedsAmount();
        if (keeperFee > 0 && !usdg.transfer(feeRecipient, keeperFee)) revert TokenCallFailed();
        uint256 received = _swap(amount - keeperFee);
        if (!usdc.approve(address(tokenMessenger), received)) revert TokenCallFailed();
        tokenMessenger.depositForBurn(
            received, suiDomain, suiRecipient, address(usdc), bytes32(0), 0, STANDARD_FINALITY_THRESHOLD
        );
        emit Forwarded(amount, received, suiRecipient);
    }

    /// @notice Returns the full USDG balance, without any fee, to `refundRecipient` once the refund window opens.
    function refund() external {
        if (block.timestamp < refundAfter) revert RefundNotOpen();
        uint256 amount = usdg.balanceOf(address(this));
        if (amount == 0) revert NothingToMove();
        if (!usdg.transfer(refundRecipient, amount)) revert TokenCallFailed();
        emit Refunded(amount, refundRecipient);
    }

    function _swap(uint256 amount) private returns (uint256) {
        if (!usdg.approve(address(swapRouter), amount)) revert TokenCallFailed();
        return swapRouter.exactInputSingle(
            ISwapRouter.ExactInputSingleParams({
                tokenIn: address(usdg),
                tokenOut: address(usdc),
                fee: poolFee,
                recipient: address(this),
                amountIn: amount,
                amountOutMinimum: minOutput,
                sqrtPriceLimitX96: 0
            })
        );
    }
}
