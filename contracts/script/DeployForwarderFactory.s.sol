// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {Script, console2} from "forge-std/Script.sol";
import {ForwarderFactory} from "../src/ForwarderFactory.sol";
import {Routes} from "./Routes.sol";

/// Deploys the factory with the official addresses of the connected chain (Sepolia or Ethereum).
/// Usage: forge script script/DeployForwarderFactory.s.sol --rpc-url sepolia --account <keystore> --broadcast
contract DeployForwarderFactory is Script {
    function run() external returns (ForwarderFactory factory) {
        vm.startBroadcast();
        factory = new ForwarderFactory(Routes.current());
        vm.stopBroadcast();
        console2.log("ForwarderFactory", address(factory));
    }
}
