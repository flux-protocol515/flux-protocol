// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {IERC20} from "./interfaces/IERC20.sol";
import {ISwapRouter} from "./interfaces/ISwapRouter.sol";

/// Contracts every receiver of one factory uses. Fixed when the factory is deployed.
struct StockRoute {
    IERC20 usdg;
    ISwapRouter swapRouter;
}

/// Terms of one purchase. The receiver address commits to every field.
struct StockPurchase {
    address stock;
    /// Fee tier of the USDG/stock pool, in hundredths of a basis point.
    uint24 poolFee;
    /// Receives the stock, or the USDG when the purchase does not happen.
    address recipient;
    /// Least amount of stock the swap may return after the keeper fee is taken.
    uint256 minStock;
    /// From this time on, anyone may send the USDG to `recipient` instead of buying.
    uint256 releaseAfter;
    /// Paid in USDG to `feeRecipient`, and only when the purchase succeeds.
    uint256 keeperFee;
    address feeRecipient;
    bytes32 purchaseId;
}
