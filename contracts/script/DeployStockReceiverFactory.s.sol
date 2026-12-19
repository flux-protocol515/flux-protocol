// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {Script, console2} from "forge-std/Script.sol";
import {StockReceiverFactory} from "../src/StockReceiverFactory.sol";
import {StockRoutes} from "./StockRoutes.sol";

/// Deploys the factory on Robinhood Chain with the official addresses.
/// Usage: forge script script/DeployStockReceiverFactory.s.sol --rpc-url robinhood --account <keystore> --broadcast
contract DeployStockReceiverFactory is Script {
    function run() external returns (StockReceiverFactory factory) {
        vm.startBroadcast();
        factory = new StockReceiverFactory(StockRoutes.current());
        vm.stopBroadcast();
        console2.log("StockReceiverFactory", address(factory));
    }
}
