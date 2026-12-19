// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {Test, Vm} from "forge-std/Test.sol";
import {Routes} from "../script/Routes.sol";
import {ReverseForwarderFactory} from "../src/ReverseForwarderFactory.sol";
import {ReverseRoute, ReverseTransfer} from "../src/ReverseForwarderTypes.sol";
import {UsdcForwarder} from "../src/UsdcForwarder.sol";

interface IReverseQuoter {
    struct QuoteParams {
        address tokenIn;
        address tokenOut;
        uint256 amountIn;
        uint24 fee;
        uint160 sqrtPriceLimitX96;
    }

    function quoteExactInputSingle(QuoteParams memory params) external returns (uint256, uint160, uint32, uint256);
}

/// Runs against a fork with the real USDC, USDG, Uniswap and Circle CCTP contracts.
abstract contract ReverseForwarderFactoryForkTest is Test {
    uint256 internal constant AMOUNT = 5_000_000;
    uint256 internal constant KEEPER_FEE = 700_000;
    bytes32 internal constant CCTP_BURN =
        keccak256("DepositForBurn(address,uint256,address,bytes32,uint32,bytes32,bytes32,uint256,uint32,bytes)");

    ReverseRoute internal route;
    ReverseForwarderFactory internal factory;
    ReverseTransfer internal transfer;
    uint256 internal quoted;

    function _network() internal pure virtual returns (string memory rpc, IReverseQuoter quoter);

    function setUp() public {
        (string memory rpc, IReverseQuoter quoter) = _network();
        vm.createSelectFork(rpc);
        route = Routes.reverseCurrent();
        factory = new ReverseForwarderFactory(route);
        quoted = _quote(quoter);
        transfer = ReverseTransfer({
            suiRecipient: keccak256("sui-recipient"),
            refundRecipient: makeAddr("refundRecipient"),
            refundAfter: block.timestamp + 1 days,
            minOutput: quoted,
            keeperFee: KEEPER_FEE,
            feeRecipient: makeAddr("feeRecipient"),
            transferId: keccak256("flux-reverse-1")
        });
    }

    function test_predictMatchesDeployedAddress() public {
        address predicted = factory.predict(transfer);
        assertEq(address(factory.deploy(transfer)), predicted);
    }

    function test_addressCommitsToEveryTerm() public {
        address original = factory.predict(transfer);
        ReverseTransfer memory changed = transfer;
        changed.suiRecipient = keccak256("attacker");
        assertTrue(factory.predict(changed) != original);
        changed = transfer;
        changed.refundRecipient = makeAddr("attacker");
        assertTrue(factory.predict(changed) != original);
        changed = transfer;
        changed.refundAfter = 0;
        assertTrue(factory.predict(changed) != original);
        changed = transfer;
        changed.minOutput = 0;
        assertTrue(factory.predict(changed) != original);
        changed = transfer;
        changed.keeperFee = KEEPER_FEE + 1;
        assertTrue(factory.predict(changed) != original);
        changed = transfer;
        changed.feeRecipient = makeAddr("attacker");
        assertTrue(factory.predict(changed) != original);
        changed = transfer;
        changed.transferId = keccak256("flux-reverse-2");
        assertTrue(factory.predict(changed) != original);
    }

    function test_forwardSwapsAndBurnsUsdcToSui() public {
        address forwarder = factory.predict(transfer);
        deal(address(route.usdg), forwarder, AMOUNT);
        vm.recordLogs();
        vm.prank(makeAddr("anyone"));
        factory.deployAndForward(transfer);

        assertEq(route.usdg.balanceOf(forwarder), 0);
        assertEq(route.usdc.balanceOf(forwarder), 0);
        assertEq(route.usdg.balanceOf(transfer.feeRecipient), KEEPER_FEE);
        _assertBurn(vm.getRecordedLogs(), forwarder);
    }

    function test_forwardRevertsBelowMinimumOutputAndKeepsFunds() public {
        transfer.minOutput = quoted + 1;
        address forwarder = factory.predict(transfer);
        deal(address(route.usdg), forwarder, AMOUNT);
        vm.expectRevert("Too little received");
        factory.deployAndForward(transfer);
        assertEq(route.usdg.balanceOf(forwarder), AMOUNT);
        assertEq(route.usdg.balanceOf(transfer.feeRecipient), 0);
    }

    function test_forwardRevertsWhenFeeTakesEverything() public {
        transfer.keeperFee = AMOUNT;
        address forwarder = factory.predict(transfer);
        deal(address(route.usdg), forwarder, AMOUNT);
        vm.expectRevert(UsdcForwarder.FeeExceedsAmount.selector);
        factory.deployAndForward(transfer);
        assertEq(route.usdg.balanceOf(forwarder), AMOUNT);
    }

    function test_callerNeverReceivesTheFee() public {
        address forwarder = factory.predict(transfer);
        deal(address(route.usdg), forwarder, AMOUNT);
        address caller = makeAddr("anyone");
        vm.prank(caller);
        factory.deployAndForward(transfer);
        assertEq(route.usdc.balanceOf(caller), 0);
        assertEq(route.usdg.balanceOf(caller), 0);
    }

    function test_forwardWithoutFeeSwapsEverything() public {
        transfer.keeperFee = 0;
        address forwarder = factory.predict(transfer);
        deal(address(route.usdg), forwarder, AMOUNT);
        factory.deployAndForward(transfer);
        assertEq(route.usdg.balanceOf(forwarder), 0);
        assertEq(route.usdg.balanceOf(transfer.feeRecipient), 0);
    }

    function test_forwardRevertsWhenEmpty() public {
        UsdcForwarder forwarder = factory.deploy(transfer);
        vm.expectRevert(UsdcForwarder.NothingToMove.selector);
        forwarder.forward();
    }

    function test_refundBlockedBeforeWindow() public {
        UsdcForwarder forwarder = _fundedForwarder();
        vm.expectRevert(UsdcForwarder.RefundNotOpen.selector);
        forwarder.refund();
    }

    function test_refundReturnsFundsAfterWindow() public {
        UsdcForwarder forwarder = _fundedForwarder();
        vm.warp(transfer.refundAfter);
        forwarder.refund();
        assertEq(route.usdg.balanceOf(transfer.refundRecipient), AMOUNT);
        assertEq(route.usdg.balanceOf(address(forwarder)), 0);
        assertEq(route.usdg.balanceOf(transfer.feeRecipient), 0);
    }

    function test_refundImpossibleAfterForward() public {
        UsdcForwarder forwarder = _fundedForwarder();
        forwarder.forward();
        vm.warp(transfer.refundAfter);
        vm.expectRevert(UsdcForwarder.NothingToMove.selector);
        forwarder.refund();
    }

    function _assertBurn(Vm.Log[] memory logs, address forwarder) private view {
        for (uint256 i = 0; i < logs.length; i++) {
            if (logs[i].emitter != address(route.tokenMessenger) || logs[i].topics[0] != CCTP_BURN) continue;
            (uint256 amount, bytes32 recipient, uint32 domain,,, uint256 maxFee,) =
                abi.decode(logs[i].data, (uint256, bytes32, uint32, bytes32, bytes32, uint256, bytes));
            assertEq(logs[i].topics[1], bytes32(uint256(uint160(address(route.usdc)))));
            assertEq(logs[i].topics[2], bytes32(uint256(uint160(forwarder))));
            assertEq(amount, quoted);
            assertEq(recipient, transfer.suiRecipient);
            assertEq(domain, route.suiDomain);
            assertEq(maxFee, 0);
            return;
        }
        revert("CCTP burn not found");
    }

    function _quote(IReverseQuoter quoter) private returns (uint256 output) {
        (output,,,) = quoter.quoteExactInputSingle(
            IReverseQuoter.QuoteParams(address(route.usdg), address(route.usdc), AMOUNT - KEEPER_FEE, route.poolFee, 0)
        );
    }

    function _fundedForwarder() private returns (UsdcForwarder forwarder) {
        forwarder = factory.deploy(transfer);
        deal(address(route.usdg), address(forwarder), AMOUNT);
    }
}

contract SepoliaReverseForwarderFactoryTest is ReverseForwarderFactoryForkTest {
    function _network() internal pure override returns (string memory, IReverseQuoter) {
        return ("sepolia", IReverseQuoter(0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3));
    }
}

contract EthereumReverseForwarderFactoryTest is ReverseForwarderFactoryForkTest {
    function _network() internal pure override returns (string memory, IReverseQuoter) {
        return ("ethereum", IReverseQuoter(0x61fFE014bA17989E743c5F6cB21bF9697530B21e));
    }
}
