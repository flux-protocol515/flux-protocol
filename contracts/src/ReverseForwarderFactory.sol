// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {ReverseRoute, ReverseTransfer} from "./ReverseForwarderTypes.sol";
import {UsdcForwarder} from "./UsdcForwarder.sol";
import {IERC20} from "./interfaces/IERC20.sol";
import {ISwapRouter} from "./interfaces/ISwapRouter.sol";
import {ITokenMessengerV2} from "./interfaces/ITokenMessengerV2.sol";

/// @title ReverseForwarderFactory
/// @notice Deploys UsdcForwarder contracts with CREATE2 so their address is known before PATH sends USDG.
contract ReverseForwarderFactory {
    IERC20 public immutable usdc;
    IERC20 public immutable usdg;
    ISwapRouter public immutable swapRouter;
    uint24 public immutable poolFee;
    ITokenMessengerV2 public immutable tokenMessenger;
    uint32 public immutable suiDomain;

    event ForwarderDeployed(address indexed forwarder, bytes32 indexed transferId);

    error DeployFailed();

    constructor(ReverseRoute memory r) {
        usdc = r.usdc;
        usdg = r.usdg;
        swapRouter = r.swapRouter;
        poolFee = r.poolFee;
        tokenMessenger = r.tokenMessenger;
        suiDomain = r.suiDomain;
    }

    function route() public view returns (ReverseRoute memory) {
        return ReverseRoute(usdc, usdg, swapRouter, poolFee, tokenMessenger, suiDomain);
    }

    function predict(ReverseTransfer calldata t) public view returns (address) {
        bytes32 hash = keccak256(abi.encodePacked(bytes1(0xff), address(this), t.transferId, keccak256(_initCode(t))));
        return address(uint160(uint256(hash)));
    }

    /// @notice Deploys the forwarder if needed. Safe to call repeatedly.
    function deploy(ReverseTransfer calldata t) public returns (UsdcForwarder forwarder) {
        address predicted = predict(t);
        if (predicted.code.length > 0) return UsdcForwarder(predicted);
        bytes memory initCode = _initCode(t);
        bytes32 salt = t.transferId;
        address deployed;
        assembly {
            deployed := create2(0, add(initCode, 0x20), mload(initCode), salt)
        }
        if (deployed != predicted) revert DeployFailed();
        emit ForwarderDeployed(deployed, t.transferId);
        return UsdcForwarder(deployed);
    }

    /// @notice Deploys (if needed) and forwards in one transaction. Callable by anyone.
    function deployAndForward(ReverseTransfer calldata t) external {
        deploy(t).forward();
    }

    function _initCode(ReverseTransfer calldata t) private view returns (bytes memory) {
        return abi.encodePacked(type(UsdcForwarder).creationCode, abi.encode(route(), t));
    }
}
