// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {Route, Transfer} from "./ForwarderTypes.sol";
import {UsdgForwarder} from "./UsdgForwarder.sol";
import {IERC20} from "./interfaces/IERC20.sol";
import {IPathMessenger} from "./interfaces/IPathMessenger.sol";
import {ISwapRouter} from "./interfaces/ISwapRouter.sol";

/// @title ForwarderFactory
/// @notice Deploys forwarders with CREATE2 so their address is known before leg 1 sends funds.
/// The address commits to every transfer term, so changing any of them changes the address.
contract ForwarderFactory {
    IERC20 public immutable usdc;
    IERC20 public immutable usdg;
    ISwapRouter public immutable swapRouter;
    uint24 public immutable poolFee;
    IPathMessenger public immutable path;
    uint16 public immutable pathChainId;

    event ForwarderDeployed(address indexed forwarder, bytes32 indexed transferId);

    error DeployFailed();

    constructor(Route memory r) {
        usdc = r.usdc;
        usdg = r.usdg;
        swapRouter = r.swapRouter;
        poolFee = r.poolFee;
        path = r.path;
        pathChainId = r.pathChainId;
    }

    function route() public view returns (Route memory) {
        return Route(usdc, usdg, swapRouter, poolFee, path, pathChainId);
    }

    function predict(Transfer calldata t) public view returns (address) {
        bytes32 hash = keccak256(abi.encodePacked(bytes1(0xff), address(this), t.transferId, keccak256(_initCode(t))));
        return address(uint160(uint256(hash)));
    }

    /// @notice Deploys the forwarder if needed. Safe to call repeatedly.
    function deploy(Transfer calldata t) public returns (UsdgForwarder forwarder) {
        address predicted = predict(t);
        if (predicted.code.length > 0) return UsdgForwarder(predicted);
        bytes memory initCode = _initCode(t);
        bytes32 salt = t.transferId;
        address deployed;
        assembly {
            deployed := create2(0, add(initCode, 0x20), mload(initCode), salt)
        }
        if (deployed != predicted) revert DeployFailed();
        emit ForwarderDeployed(deployed, t.transferId);
        return UsdgForwarder(deployed);
    }

    /// @notice Deploys (if needed) and forwards in one transaction. Callable by anyone.
    function deployAndForward(Transfer calldata t) external {
        deploy(t).forward();
    }

    function _initCode(Transfer calldata t) private view returns (bytes memory) {
        return abi.encodePacked(type(UsdgForwarder).creationCode, abi.encode(route(), t));
    }
}
