// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {StockPurchase, StockRoute} from "./StockPurchaseTypes.sol";
import {StockReceiver} from "./StockReceiver.sol";
import {IERC20} from "./interfaces/IERC20.sol";
import {ISwapRouter} from "./interfaces/ISwapRouter.sol";

/// @title StockReceiverFactory
/// @notice Deploys StockReceiver contracts with CREATE2 so their address is known before PATH sends USDG.
/// The stock and its pool are part of each purchase, so one factory serves every stock.
contract StockReceiverFactory {
    IERC20 public immutable usdg;
    ISwapRouter public immutable swapRouter;

    event ReceiverDeployed(address indexed receiver, bytes32 indexed purchaseId);

    error DeployFailed();

    constructor(StockRoute memory r) {
        usdg = r.usdg;
        swapRouter = r.swapRouter;
    }

    function route() public view returns (StockRoute memory) {
        return StockRoute(usdg, swapRouter);
    }

    function predict(StockPurchase calldata p) public view returns (address) {
        bytes32 hash = keccak256(abi.encodePacked(bytes1(0xff), address(this), p.purchaseId, keccak256(_initCode(p))));
        return address(uint160(uint256(hash)));
    }

    /// @notice Deploys the receiver if needed. Safe to call repeatedly.
    function deploy(StockPurchase calldata p) public returns (StockReceiver receiver) {
        address predicted = predict(p);
        if (predicted.code.length > 0) return StockReceiver(predicted);
        bytes memory initCode = _initCode(p);
        bytes32 salt = p.purchaseId;
        address deployed;
        assembly {
            deployed := create2(0, add(initCode, 0x20), mload(initCode), salt)
        }
        if (deployed != predicted) revert DeployFailed();
        emit ReceiverDeployed(deployed, p.purchaseId);
        return StockReceiver(deployed);
    }

    /// @notice Deploys (if needed) and buys in one transaction. Callable by anyone.
    function deployAndBuy(StockPurchase calldata p) external {
        deploy(p).buy();
    }

    /// @notice Deploys (if needed) and sends the USDG to the recipient. Only works after `releaseAfter`.
    function deployAndRelease(StockPurchase calldata p) external {
        deploy(p).release();
    }

    function _initCode(StockPurchase calldata p) private view returns (bytes memory) {
        return abi.encodePacked(type(StockReceiver).creationCode, abi.encode(route(), p));
    }
}
