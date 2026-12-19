// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {Script, console2} from "forge-std/Script.sol";
import {IPathMessenger, SellRouter} from "../src/SellRouter.sol";
import {StockRoutes} from "./StockRoutes.sol";

/// Deploys SellRouter on Robinhood Chain with the official USDG, Uniswap SwapRouter02, and Paxos PATH messenger.
contract DeploySellRouter is Script {
    address constant ROBINHOOD_PATH_MESSENGER = 0xB1d84E3fE81Ed394677FDa105bF966288287d656;

    function run() external returns (SellRouter router) {
        vm.startBroadcast();
        router = new SellRouter(StockRoutes.current(), IPathMessenger(ROBINHOOD_PATH_MESSENGER));
        vm.stopBroadcast();
        console2.log("SellRouter", address(router));
    }
}
