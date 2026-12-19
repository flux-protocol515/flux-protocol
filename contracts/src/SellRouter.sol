// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {StockRoute} from "./StockPurchaseTypes.sol";
import {IERC20} from "./interfaces/IERC20.sol";
import {ISwapRouter} from "./interfaces/ISwapRouter.sol";

interface IERC20Sellable is IERC20 {
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function permit(
        address owner,
        address spender,
        uint256 value,
        uint256 deadline,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) external;
}

interface IPathMessenger {
    function sendTo(
        address token,
        uint256 amount,
        uint16 destinationChainId,
        bytes32 destinationAddress,
        uint64 features
    ) external;
}

/// @title SellRouter
/// @notice Stateless router on Robinhood Chain that swaps a stock token into USDG and sends it
/// through Paxos PATH to a FLUX reverse forwarder in one transaction. Holds no funds and has no owner.
contract SellRouter {
    IERC20 public immutable usdg;
    ISwapRouter public immutable swapRouter;
    IPathMessenger public immutable pathMessenger;

    event SoldAndBridged(
        address indexed seller,
        address indexed stock,
        uint256 stockIn,
        uint256 usdgOut,
        bytes32 indexed forwarder
    );

    error ZeroAmount();
    error TokenCallFailed();

    constructor(StockRoute memory route, IPathMessenger _pathMessenger) {
        usdg = route.usdg;
        swapRouter = route.swapRouter;
        pathMessenger = _pathMessenger;
    }

    function sellAndBridge(
        address stock,
        uint24 poolFee,
        uint256 stockAmount,
        uint256 minUsdgOut,
        uint32 destinationChainId,
        bytes32 forwarder
    ) external returns (uint256 usdgOut) {
        return _sellAndBridge(stock, poolFee, stockAmount, minUsdgOut, destinationChainId, forwarder);
    }

    function sellAndBridgeWithPermit(
        address stock,
        uint24 poolFee,
        uint256 stockAmount,
        uint256 minUsdgOut,
        uint32 destinationChainId,
        bytes32 forwarder,
        uint256 deadline,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) external returns (uint256 usdgOut) {
        IERC20Sellable(stock).permit(msg.sender, address(this), stockAmount, deadline, v, r, s);
        return _sellAndBridge(stock, poolFee, stockAmount, minUsdgOut, destinationChainId, forwarder);
    }

    function _sellAndBridge(
        address stock,
        uint24 poolFee,
        uint256 stockAmount,
        uint256 minUsdgOut,
        uint32 destinationChainId,
        bytes32 forwarder
    ) private returns (uint256 usdgOut) {
        if (stockAmount == 0) revert ZeroAmount();
        IERC20Sellable token = IERC20Sellable(stock);
        if (!token.transferFrom(msg.sender, address(this), stockAmount)) revert TokenCallFailed();
        if (!token.approve(address(swapRouter), stockAmount)) revert TokenCallFailed();
        usdgOut = swapRouter.exactInputSingle(
            ISwapRouter.ExactInputSingleParams({
                tokenIn: stock,
                tokenOut: address(usdg),
                fee: poolFee,
                recipient: address(this),
                amountIn: stockAmount,
                amountOutMinimum: minUsdgOut,
                sqrtPriceLimitX96: 0
            })
        );
        if (!usdg.approve(address(pathMessenger), usdgOut)) revert TokenCallFailed();
        pathMessenger.sendTo(address(usdg), usdgOut, uint16(destinationChainId), forwarder, 0);
        emit SoldAndBridged(msg.sender, stock, stockAmount, usdgOut, forwarder);
    }
}
