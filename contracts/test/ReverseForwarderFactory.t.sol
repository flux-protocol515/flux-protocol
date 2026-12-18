// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {ReverseForwarderFactory} from "../src/ReverseForwarderFactory.sol";
import {ReverseRoute, ReverseTransfer} from "../src/ReverseForwarderTypes.sol";
import {UsdcForwarder} from "../src/UsdcForwarder.sol";
import {IERC20} from "../src/interfaces/IERC20.sol";
import {ISwapRouter} from "../src/interfaces/ISwapRouter.sol";
import {ITokenMessengerV2} from "../src/interfaces/ITokenMessengerV2.sol";

contract MockToken is IERC20 {
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    function mint(address to, uint256 amount) external {
        balanceOf[to] += amount;
    }

    function approve(address spender, uint256 amount) external returns (bool) {
        allowance[msg.sender][spender] = amount;
        return true;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        require(balanceOf[msg.sender] >= amount, "balance");
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        require(balanceOf[from] >= amount, "balance");
        require(allowance[from][msg.sender] >= amount, "allowance");
        allowance[from][msg.sender] -= amount;
        balanceOf[from] -= amount;
        balanceOf[to] += amount;
        return true;
    }
}

contract MockRouter is ISwapRouter {
    MockToken public immutable usdg;
    MockToken public immutable usdc;

    constructor(MockToken _usdg, MockToken _usdc) {
        usdg = _usdg;
        usdc = _usdc;
    }

    function exactInputSingle(ExactInputSingleParams calldata params) external payable returns (uint256 amountOut) {
        usdg.transferFrom(msg.sender, address(this), params.amountIn);
        amountOut = params.amountIn - 1_000;
        require(amountOut >= params.amountOutMinimum, "slippage");
        usdc.mint(params.recipient, amountOut);
    }
}

contract MockTokenMessenger is ITokenMessengerV2 {
    uint256 public lastAmount;
    uint32 public lastDomain;
    bytes32 public lastRecipient;
    address public lastBurnToken;

    function depositForBurn(
        uint256 amount,
        uint32 destinationDomain,
        bytes32 mintRecipient,
        address burnToken,
        bytes32,
        uint256,
        uint32
    ) external {
        MockToken(burnToken).transferFrom(msg.sender, address(this), amount);
        lastAmount = amount;
        lastDomain = destinationDomain;
        lastRecipient = mintRecipient;
        lastBurnToken = burnToken;
    }
}

contract ReverseForwarderFactoryTest is Test {
    MockToken internal usdc;
    MockToken internal usdg;
    MockRouter internal router;
    MockTokenMessenger internal messenger;
    ReverseForwarderFactory internal factory;
    ReverseTransfer internal transfer;

    function setUp() public {
        usdc = new MockToken();
        usdg = new MockToken();
        router = new MockRouter(usdg, usdc);
        messenger = new MockTokenMessenger();
        factory = new ReverseForwarderFactory(
            ReverseRoute({
                usdc: usdc,
                usdg: usdg,
                swapRouter: router,
                poolFee: 100,
                tokenMessenger: messenger,
                suiDomain: 8
            })
        );
        transfer = ReverseTransfer({
            suiRecipient: bytes32(uint256(0x1234)),
            refundRecipient: makeAddr("refund"),
            refundAfter: block.timestamp + 1 days,
            minOutput: 4_990_000,
            transferId: keccak256("reverse-1")
        });
    }

    function test_predictMatchesDeployedAddress() public {
        address predicted = factory.predict(transfer);
        assertEq(address(factory.deploy(transfer)), predicted);
    }

    function test_deployAndForwardBurnsUsdcToSui() public {
        address predicted = factory.predict(transfer);
        usdg.mint(predicted, 5_000_000);
        factory.deployAndForward(transfer);
        assertEq(messenger.lastAmount(), 4_999_000);
        assertEq(messenger.lastDomain(), 8);
        assertEq(messenger.lastRecipient(), transfer.suiRecipient);
        assertEq(messenger.lastBurnToken(), address(usdc));
        assertEq(usdg.balanceOf(predicted), 0);
    }

    function test_refundOnlyAfterWindow() public {
        UsdcForwarder forwarder = factory.deploy(transfer);
        usdg.mint(address(forwarder), 5_000_000);
        vm.expectRevert(UsdcForwarder.RefundNotOpen.selector);
        forwarder.refund();
        vm.warp(transfer.refundAfter);
        forwarder.refund();
        assertEq(usdg.balanceOf(transfer.refundRecipient), 5_000_000);
    }
}
