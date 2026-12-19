// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {StockRoute} from "../src/StockPurchaseTypes.sol";
import {IERC20} from "../src/interfaces/IERC20.sol";
import {ISwapRouter} from "../src/interfaces/ISwapRouter.sol";

/// Official addresses on Robinhood Chain, shared by the script and the fork tests.
/// Sources: docs.paxos.com/guides/path/supported-networks (USDG),
/// developers.uniswap.org/docs/protocols/v3/deployments/v3-robinhood-chain-deployments (SwapRouter02).
library StockRoutes {
    error UnsupportedChain(uint256 chainId);

    function current() internal view returns (StockRoute memory) {
        if (block.chainid != 4663) revert UnsupportedChain(block.chainid);
        return StockRoute({
            usdg: IERC20(0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168),
            swapRouter: ISwapRouter(0xCaf681a66D020601342297493863E78C959E5cb2)
        });
    }
}
