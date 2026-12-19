// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {IPathMessenger, SellRouter} from "../src/SellRouter.sol";
import {StockRoute} from "../src/StockPurchaseTypes.sol";
import {IERC20} from "../src/interfaces/IERC20.sol";
import {ISwapRouter} from "../src/interfaces/ISwapRouter.sol";

contract MockPermitToken {
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;
    bool public permitCalled;

    function mint(address to, uint256 amount) external {
        balanceOf[to] += amount;
    }

    function approve(address spender, uint256 amount) external returns (bool) {
        allowance[msg.sender][spender] = amount;
        return true;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        require(balanceOf[msg.sender] >= amount, "bal");
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        require(balanceOf[from] >= amount, "bal");
        require(allowance[from][msg.sender] >= amount, "allow");
        allowance[from][msg.sender] -= amount;
        balanceOf[from] -= amount;
        balanceOf[to] += amount;
        return true;
    }

    function permit(address owner, address spender, uint256 value, uint256, uint8, bytes32, bytes32) external {
        permitCalled = true;
        allowance[owner][spender] = value;
    }
}

contract MockSwapRouter is ISwapRouter {
    uint256 public rateOut;

    constructor(uint256 _rateOut) {
        rateOut = _rateOut;
    }

    function exactInputSingle(ExactInputSingleParams calldata params) external payable returns (uint256 amountOut) {
        MockPermitToken(params.tokenIn).transferFrom(msg.sender, address(this), params.amountIn);
        require(rateOut >= params.amountOutMinimum, "slippage");
        MockPermitToken(params.tokenOut).mint(params.recipient, rateOut);
        return rateOut;
    }
}

contract MockPathMessenger is IPathMessenger {
    address public lastToken;
    uint256 public lastAmount;
    uint32 public lastDestChain;
    bytes32 public lastRecipient;

    function sendTo(
        address token,
        uint256 amount,
        uint16 destinationChainId,
        bytes32 destinationAddress,
        uint64
    ) external {
        MockPermitToken(token).transferFrom(msg.sender, address(this), amount);
        lastToken = token;
        lastAmount = amount;
        lastDestChain = destinationChainId;
        lastRecipient = destinationAddress;
    }
}

contract SellRouterTest is Test {
    MockPermitToken usdg;
    MockPermitToken stock;
    MockSwapRouter swapRouter;
    MockPathMessenger messenger;
    SellRouter router;

    address seller = address(0xBEEF);
    bytes32 forwarder = bytes32(uint256(0xCAFE));

    function setUp() public {
        usdg = new MockPermitToken();
        stock = new MockPermitToken();
        swapRouter = new MockSwapRouter(150_000_000); // 150 USDG
        messenger = new MockPathMessenger();
        router = new SellRouter(
            StockRoute({usdg: IERC20(address(usdg)), swapRouter: ISwapRouter(address(swapRouter))}),
            messenger
        );
        stock.mint(seller, 1e18);
    }

    function testSellAndBridge() public {
        vm.startPrank(seller);
        stock.approve(address(router), 1e18);
        uint256 usdgOut = router.sellAndBridge(address(stock), 500, 1e18, 140_000_000, 1, forwarder);
        vm.stopPrank();

        assertEq(usdgOut, 150_000_000);
        assertEq(stock.balanceOf(address(router)), 0);
        assertEq(usdg.balanceOf(address(router)), 0);
        assertEq(messenger.lastAmount(), 150_000_000);
        assertEq(messenger.lastDestChain(), 1);
        assertEq(messenger.lastRecipient(), forwarder);
    }

    function testSellAndBridgeWithPermit() public {
        vm.prank(seller);
        uint256 usdgOut = router.sellAndBridgeWithPermit(
            address(stock),
            500,
            1e18,
            140_000_000,
            1,
            forwarder,
            block.timestamp + 600,
            27,
            bytes32(uint256(1)),
            bytes32(uint256(2))
        );

        assertTrue(stock.permitCalled());
        assertEq(usdgOut, 150_000_000);
        assertEq(usdg.balanceOf(address(router)), 0);
    }

    function testRevertsOnZeroAmount() public {
        vm.prank(seller);
        vm.expectRevert(SellRouter.ZeroAmount.selector);
        router.sellAndBridge(address(stock), 500, 0, 0, 1, forwarder);
    }

    function testRevertsWhenBelowMinUsdgOut() public {
        vm.startPrank(seller);
        stock.approve(address(router), 1e18);
        vm.expectRevert(bytes("slippage"));
        router.sellAndBridge(address(stock), 500, 1e18, 200_000_000, 1, forwarder);
        vm.stopPrank();
    }
}
