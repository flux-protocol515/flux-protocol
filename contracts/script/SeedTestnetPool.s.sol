// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {Script, console2} from "forge-std/Script.sol";
import {Route} from "../src/ForwarderTypes.sol";
import {ISwapRouter} from "../src/interfaces/ISwapRouter.sol";
import {Routes} from "./Routes.sol";

interface IPositionManager {
    struct MintParams {
        address token0;
        address token1;
        uint24 fee;
        int24 tickLower;
        int24 tickUpper;
        uint256 amount0Desired;
        uint256 amount1Desired;
        uint256 amount0Min;
        uint256 amount1Min;
        address recipient;
        uint256 deadline;
    }

    function mint(MintParams calldata params)
        external
        payable
        returns (uint256 tokenId, uint128 liquidity, uint256 amount0, uint256 amount1);
}

/// Sepolia only. Brings the USDC/USDG pool back to 1:1 and adds liquidity around that price, using
/// the caller's faucet tokens. Selling USDG first also returns the pool's underpriced USDC.
/// Usage: forge script script/SeedTestnetPool.s.sol --rpc-url sepolia --account <keystore> --broadcast
contract SeedTestnetPool is Script {
    IPositionManager internal constant POSITIONS = IPositionManager(0x1238536071E1c677A632429e3655c799b22cDA52);
    /// sqrt(1) in Q64.96: both tokens have 6 decimals, so this is the 1:1 price.
    uint160 internal constant PAR = 2 ** 96;
    /// About 1% either side of par.
    int24 internal constant RANGE = 100;

    error SepoliaOnly();

    function run() external {
        if (block.chainid != 11155111) revert SepoliaOnly();
        vm.startBroadcast();
        (, address sender,) = vm.readCallers();
        seed(Routes.sepolia(), sender);
        vm.stopBroadcast();
    }

    function seed(Route memory route, address owner) public {
        route.usdg.approve(address(route.swapRouter), type(uint256).max);
        _sellToPar(route, owner);
        route.usdg.approve(address(route.swapRouter), 0);
        _addLiquidity(route, owner);
    }

    function _sellToPar(Route memory route, address owner) private {
        uint256 received = route.swapRouter
            .exactInputSingle(
                ISwapRouter.ExactInputSingleParams({
                    tokenIn: address(route.usdg),
                    tokenOut: address(route.usdc),
                    fee: route.poolFee,
                    recipient: owner,
                    amountIn: route.usdg.balanceOf(owner),
                    amountOutMinimum: 0,
                    sqrtPriceLimitX96: PAR
                })
            );
        console2.log("USDC received while restoring the price", received);
    }

    function _addLiquidity(Route memory route, address owner) private {
        uint256 usdcAmount = route.usdc.balanceOf(owner);
        uint256 usdgAmount = route.usdg.balanceOf(owner);
        route.usdc.approve(address(POSITIONS), usdcAmount);
        route.usdg.approve(address(POSITIONS), usdgAmount);
        (uint256 tokenId,, uint256 usdcUsed, uint256 usdgUsed) = POSITIONS.mint(
            IPositionManager.MintParams({
                token0: address(route.usdc),
                token1: address(route.usdg),
                fee: route.poolFee,
                tickLower: -RANGE,
                tickUpper: RANGE,
                amount0Desired: usdcAmount,
                amount1Desired: usdgAmount,
                amount0Min: 0,
                amount1Min: 0,
                recipient: owner,
                deadline: block.timestamp + 1 hours
            })
        );
        console2.log("Liquidity position", tokenId);
        console2.log("USDC added", usdcUsed);
        console2.log("USDG added", usdgUsed);
    }
}
