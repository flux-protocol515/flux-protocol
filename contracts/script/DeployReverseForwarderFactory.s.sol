// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {Script, console2} from "forge-std/Script.sol";
import {ReverseForwarderFactory} from "../src/ReverseForwarderFactory.sol";
import {Routes} from "./Routes.sol";

/// Deploys the reverse factory (Robinhood -> Sui) on the connected parent chain (Sepolia or Ethereum).
contract DeployReverseForwarderFactory is Script {
    function run() external returns (ReverseForwarderFactory factory) {
        vm.startBroadcast();
        factory = new ReverseForwarderFactory(Routes.reverseCurrent());
        vm.stopBroadcast();
        console2.log("ReverseForwarderFactory", address(factory));
    }
}
