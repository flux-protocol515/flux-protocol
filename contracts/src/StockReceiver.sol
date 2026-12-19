// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {StockPurchase, StockRoute} from "./StockPurchaseTypes.sol";
import {IERC20} from "./interfaces/IERC20.sol";
import {ISwapRouter} from "./interfaces/ISwapRouter.sol";

/// @title StockReceiver
/// @notice One-use address on Robinhood Chain for a single stock purchase. Paxos PATH delivers USDG
/// here; anyone may then buy the stock, but ONLY for `recipient` and for at least `minStock`. The
/// stock goes straight from the pool to the recipient and is never held here. If nobody could buy
/// before `releaseAfter`, for example because the price moved or the issuer paused the token,
/// anyone may send the USDG to the recipient. There is no owner and no other way to move funds.
///
/// The fee goes to an address fixed in the terms, not to the caller. Paying the caller would let
/// bots copy the keeper's transaction and take the fee.
contract StockReceiver {
    IERC20 public immutable usdg;
    ISwapRouter public immutable swapRouter;
    address public immutable stock;
    uint24 public immutable poolFee;
    address public immutable recipient;
    uint256 public immutable minStock;
    uint256 public immutable releaseAfter;
    uint256 public immutable keeperFee;
    address public immutable feeRecipient;

    /// `usdgIn` includes the keeper fee and leaves out USDG returned to the recipient.
    event Bought(uint256 usdgIn, uint256 stockOut, address indexed stock, address indexed recipient);
    event Released(uint256 amount, address indexed recipient);

    error NothingToMove();
    error FeeExceedsAmount();
    error ReleaseNotOpen();
    error TokenCallFailed();

    constructor(StockRoute memory route, StockPurchase memory p) {
        usdg = route.usdg;
        swapRouter = route.swapRouter;
        stock = p.stock;
        poolFee = p.poolFee;
        recipient = p.recipient;
        minStock = p.minStock;
        releaseAfter = p.releaseAfter;
        keeperFee = p.keeperFee;
        feeRecipient = p.feeRecipient;
    }

    /// @notice Pays the fixed keeper fee and spends the rest of the USDG on the stock, sent to `recipient`.
    function buy() external {
        uint256 amount = usdg.balanceOf(address(this));
        if (amount == 0) revert NothingToMove();
        if (keeperFee >= amount) revert FeeExceedsAmount();
        if (keeperFee > 0 && !usdg.transfer(feeRecipient, keeperFee)) revert TokenCallFailed();
        uint256 received = _swap(amount - keeperFee);
        // A pool that runs dry takes only part of the USDG. The rest belongs to the recipient too.
        uint256 rest = usdg.balanceOf(address(this));
        if (rest > 0 && !usdg.transfer(recipient, rest)) revert TokenCallFailed();
        emit Bought(amount - rest, received, stock, recipient);
    }

    /// @notice Sends the full USDG balance, without any fee, to `recipient` once the release time has passed.
    function release() external {
        if (block.timestamp < releaseAfter) revert ReleaseNotOpen();
        uint256 amount = usdg.balanceOf(address(this));
        if (amount == 0) revert NothingToMove();
        if (!usdg.transfer(recipient, amount)) revert TokenCallFailed();
        emit Released(amount, recipient);
    }

    function _swap(uint256 amount) private returns (uint256) {
        if (!usdg.approve(address(swapRouter), amount)) revert TokenCallFailed();
        return swapRouter.exactInputSingle(
            ISwapRouter.ExactInputSingleParams({
                tokenIn: address(usdg),
                tokenOut: stock,
                fee: poolFee,
                recipient: recipient,
                amountIn: amount,
                amountOutMinimum: minStock,
                sqrtPriceLimitX96: 0
            })
        );
    }
}
