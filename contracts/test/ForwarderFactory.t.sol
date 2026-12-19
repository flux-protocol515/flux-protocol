// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {Test, Vm} from "forge-std/Test.sol";
import {Routes} from "../script/Routes.sol";
import {ForwarderFactory} from "../src/ForwarderFactory.sol";
import {Route, Transfer} from "../src/ForwarderTypes.sol";
import {UsdgForwarder} from "../src/UsdgForwarder.sol";

interface IQuoter {
    struct QuoteParams {
        address tokenIn;
        address tokenOut;
        uint256 amountIn;
        uint24 fee;
        uint160 sqrtPriceLimitX96;
    }

    function quoteExactInputSingle(QuoteParams memory params) external returns (uint256, uint160, uint32, uint256);
}

/// Runs against a fork with the real USDC, USDG, Uniswap and PATH contracts.
abstract contract ForwarderFactoryForkTest is Test {
    uint256 internal constant AMOUNT = 5_000_000;
    uint256 internal constant KEEPER_FEE = 700_000;
    bytes32 internal constant PATH_SENT = keccak256(
        "CrossChainSendInitiated(uint16,uint64,address,uint16,bytes32,uint32,uint128,uint32,uint64,bytes16,bytes32)"
    );

    Route internal route;
    ForwarderFactory internal factory;
    Transfer internal transfer;
    uint256 internal quoted;

    function _network() internal pure virtual returns (string memory rpc, IQuoter quoter);

    function setUp() public {
        (string memory rpc, IQuoter quoter) = _network();
        vm.createSelectFork(rpc);
        route = Routes.current();
        factory = new ForwarderFactory(route);
        quoted = _quote(quoter);
        transfer = Transfer({
            recipient: makeAddr("recipient"),
            refundRecipient: makeAddr("refundRecipient"),
            refundAfter: block.timestamp + 1 days,
            minOutput: quoted,
            keeperFee: KEEPER_FEE,
            feeRecipient: makeAddr("feeRecipient"),
            transferId: keccak256("flux-transfer-1")
        });
    }

    function test_predictMatchesDeployedAddress() public {
        address predicted = factory.predict(transfer);
        assertEq(address(factory.deploy(transfer)), predicted);
    }

    function test_deployIsIdempotent() public {
        address first = address(factory.deploy(transfer));
        assertEq(address(factory.deploy(transfer)), first);
    }

    function test_addressCommitsToEveryTerm() public {
        address original = factory.predict(transfer);
        Transfer memory changed = transfer;
        changed.recipient = makeAddr("attacker");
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
        changed.transferId = keccak256("flux-transfer-2");
        assertTrue(factory.predict(changed) != original);
    }

    function test_forwardSwapsAndSendsUsdgToRecipient() public {
        address forwarder = factory.predict(transfer);
        deal(address(route.usdc), forwarder, AMOUNT);
        vm.recordLogs();
        vm.prank(makeAddr("anyone"));
        factory.deployAndForward(transfer);

        assertEq(route.usdc.balanceOf(forwarder), 0);
        assertEq(route.usdg.balanceOf(forwarder), 0);
        assertEq(route.usdc.balanceOf(transfer.feeRecipient), KEEPER_FEE);
        _assertPathSend(vm.getRecordedLogs(), forwarder);
    }

    function test_forwardRevertsBelowMinimumOutputAndKeepsFunds() public {
        transfer.minOutput = quoted + 1;
        address forwarder = factory.predict(transfer);
        deal(address(route.usdc), forwarder, AMOUNT);
        vm.expectRevert("Too little received");
        factory.deployAndForward(transfer);
        assertEq(route.usdc.balanceOf(forwarder), AMOUNT);
        assertEq(route.usdc.balanceOf(transfer.feeRecipient), 0);
    }

    function test_forwardRevertsWhenFeeTakesEverything() public {
        transfer.keeperFee = AMOUNT;
        address forwarder = factory.predict(transfer);
        deal(address(route.usdc), forwarder, AMOUNT);
        vm.expectRevert(UsdgForwarder.FeeExceedsAmount.selector);
        factory.deployAndForward(transfer);
        assertEq(route.usdc.balanceOf(forwarder), AMOUNT);
    }

    function test_callerNeverReceivesTheFee() public {
        address forwarder = factory.predict(transfer);
        deal(address(route.usdc), forwarder, AMOUNT);
        address caller = makeAddr("anyone");
        vm.prank(caller);
        factory.deployAndForward(transfer);
        assertEq(route.usdc.balanceOf(caller), 0);
        assertEq(route.usdg.balanceOf(caller), 0);
    }

    function test_forwardWithoutFeeSwapsEverything() public {
        transfer.keeperFee = 0;
        address forwarder = factory.predict(transfer);
        deal(address(route.usdc), forwarder, AMOUNT);
        factory.deployAndForward(transfer);
        assertEq(route.usdc.balanceOf(forwarder), 0);
        assertEq(route.usdc.balanceOf(transfer.feeRecipient), 0);
    }

    function test_forwardRevertsWhenEmpty() public {
        UsdgForwarder forwarder = factory.deploy(transfer);
        vm.expectRevert(UsdgForwarder.NothingToMove.selector);
        forwarder.forward();
    }

    function test_refundBlockedBeforeWindow() public {
        UsdgForwarder forwarder = _fundedForwarder();
        vm.expectRevert(UsdgForwarder.RefundNotOpen.selector);
        forwarder.refund();
    }

    function test_refundReturnsFundsAfterWindow() public {
        UsdgForwarder forwarder = _fundedForwarder();
        vm.warp(transfer.refundAfter);
        forwarder.refund();
        assertEq(route.usdc.balanceOf(transfer.refundRecipient), AMOUNT);
        assertEq(route.usdc.balanceOf(address(forwarder)), 0);
        assertEq(route.usdc.balanceOf(transfer.feeRecipient), 0);
    }

    function test_refundImpossibleAfterForward() public {
        UsdgForwarder forwarder = _fundedForwarder();
        forwarder.forward();
        vm.warp(transfer.refundAfter);
        vm.expectRevert(UsdgForwarder.NothingToMove.selector);
        forwarder.refund();
    }

    function _assertPathSend(Vm.Log[] memory logs, address forwarder) private view {
        for (uint256 i = 0; i < logs.length; i++) {
            if (logs[i].emitter != address(route.path) || logs[i].topics[0] != PATH_SENT) continue;
            (,, uint16 chainId, bytes32 destination,, uint128 amount,, uint64 features,) =
                abi.decode(logs[i].data, (uint16, uint64, uint16, bytes32, uint32, uint128, uint32, uint64, bytes16));
            assertEq(logs[i].topics[1], bytes32(uint256(uint160(forwarder))));
            assertEq(chainId, route.pathChainId);
            assertEq(destination, bytes32(uint256(uint160(transfer.recipient))));
            assertEq(amount, quoted);
            assertEq(features, 1);
            return;
        }
        revert("PATH send not found");
    }

    function _quote(IQuoter quoter) private returns (uint256 output) {
        (output,,,) = quoter.quoteExactInputSingle(
            IQuoter.QuoteParams(address(route.usdc), address(route.usdg), AMOUNT - KEEPER_FEE, route.poolFee, 0)
        );
    }

    function _fundedForwarder() private returns (UsdgForwarder forwarder) {
        forwarder = factory.deploy(transfer);
        deal(address(route.usdc), address(forwarder), AMOUNT);
    }
}

contract SepoliaForwarderFactoryTest is ForwarderFactoryForkTest {
    function _network() internal pure override returns (string memory, IQuoter) {
        return ("sepolia", IQuoter(0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3));
    }
}

contract EthereumForwarderFactoryTest is ForwarderFactoryForkTest {
    function _network() internal pure override returns (string memory, IQuoter) {
        return ("ethereum", IQuoter(0x61fFE014bA17989E743c5F6cB21bF9697530B21e));
    }
}
