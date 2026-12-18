// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {Routes} from "../script/Routes.sol";
import {SeedTestnetPool} from "../script/SeedTestnetPool.s.sol";
import {Route} from "../src/ForwarderTypes.sol";
import {ISwapRouter} from "../src/interfaces/ISwapRouter.sol";

/// Proves on a Sepolia fork that seeding makes the pool usable for test transfers.
contract SeedTestnetPoolTest is Test {
    uint256 internal constant SEED = 100_000_000;
    uint256 internal constant SWAP = 5_000_000;

    function test_seedRestoresParPrice() public {
        vm.createSelectFork("sepolia");
        Route memory route = Routes.sepolia();
        SeedTestnetPool seeder = new SeedTestnetPool();
        deal(address(route.usdg), address(seeder), SEED);
        seeder.seed(route, address(seeder));

        deal(address(route.usdc), address(this), SWAP);
        route.usdc.approve(address(route.swapRouter), SWAP);
        uint256 output = route.swapRouter
            .exactInputSingle(
                ISwapRouter.ExactInputSingleParams(
                    address(route.usdc), address(route.usdg), route.poolFee, address(this), SWAP, 0, 0
                )
            );
        assertGt(output, SWAP * 99 / 100);
    }
}
