// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {Route} from "../src/ForwarderTypes.sol";
import {ReverseRoute} from "../src/ReverseForwarderTypes.sol";
import {IERC20} from "../src/interfaces/IERC20.sol";
import {IPathMessenger} from "../src/interfaces/IPathMessenger.sol";
import {ISwapRouter} from "../src/interfaces/ISwapRouter.sol";
import {ITokenMessengerV2} from "../src/interfaces/ITokenMessengerV2.sol";

/// Official addresses per chain, shared by the scripts and the fork tests.
/// Sources: developers.circle.com (USDC), docs.paxos.com/guides/path/supported-networks (USDG, PATH),
/// developers.uniswap.org/contracts/v3/reference/deployments (SwapRouter02).
library Routes {
    uint24 internal constant POOL_FEE = 100;
    uint16 internal constant PATH_ROBINHOOD = 8;
    uint32 internal constant CCTP_SUI_DOMAIN = 8;

    error UnsupportedChain(uint256 chainId);

    function current() internal view returns (Route memory) {
        if (block.chainid == 11155111) return sepolia();
        if (block.chainid == 1) return ethereum();
        revert UnsupportedChain(block.chainid);
    }

    function sepolia() internal pure returns (Route memory) {
        return Route({
            usdc: IERC20(0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238),
            usdg: IERC20(0xfBb2A78CceEb415b00300925e464C3E44E6e06b0),
            swapRouter: ISwapRouter(0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E),
            poolFee: POOL_FEE,
            path: IPathMessenger(0x387fFEF45bA169a9B0C6700f13683CFf2ea66570),
            pathChainId: PATH_ROBINHOOD
        });
    }

    function ethereum() internal pure returns (Route memory) {
        return Route({
            usdc: IERC20(0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48),
            usdg: IERC20(0xe343167631d89B6Ffc58B88d6b7fB0228795491D),
            swapRouter: ISwapRouter(0x68b3465833fb72A70ecDF485E0e4C7bD8665Fc45),
            poolFee: POOL_FEE,
            path: IPathMessenger(0x40D16A860e295fb4E096Cdb5e99C32721194add4),
            pathChainId: PATH_ROBINHOOD
        });
    }

    function reverseCurrent() internal view returns (ReverseRoute memory) {
        if (block.chainid == 11155111) return reverseSepolia();
        if (block.chainid == 1) return reverseEthereum();
        revert UnsupportedChain(block.chainid);
    }

    function reverseSepolia() internal pure returns (ReverseRoute memory) {
        Route memory r = sepolia();
        return ReverseRoute({
            usdc: r.usdc,
            usdg: r.usdg,
            swapRouter: r.swapRouter,
            poolFee: r.poolFee,
            tokenMessenger: ITokenMessengerV2(0x8FE6B999Dc680CcFDD5Bf7EB0974218be2542DAA),
            suiDomain: CCTP_SUI_DOMAIN
        });
    }

    function reverseEthereum() internal pure returns (ReverseRoute memory) {
        Route memory r = ethereum();
        return ReverseRoute({
            usdc: r.usdc,
            usdg: r.usdg,
            swapRouter: r.swapRouter,
            poolFee: r.poolFee,
            tokenMessenger: ITokenMessengerV2(0x28b5a0e9C621a5BadaA536219b3a228C8168cf5d),
            suiDomain: CCTP_SUI_DOMAIN
        });
    }
}
