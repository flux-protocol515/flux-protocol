// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {stdStorage, StdStorage} from "forge-std/StdStorage.sol";
import {Test} from "forge-std/Test.sol";
import {Vm} from "forge-std/Vm.sol";
import {StockRoutes} from "../script/StockRoutes.sol";
import {StockPurchase, StockRoute} from "../src/StockPurchaseTypes.sol";
import {StockReceiver} from "../src/StockReceiver.sol";
import {StockReceiverFactory} from "../src/StockReceiverFactory.sol";
import {IERC20} from "../src/interfaces/IERC20.sol";

interface IStockQuoter {
    struct QuoteParams {
        address tokenIn;
        address tokenOut;
        uint256 amountIn;
        uint24 fee;
        uint160 sqrtPriceLimitX96;
    }

    function quoteExactInputSingle(QuoteParams memory params) external returns (uint256, uint160, uint32, uint256);
}

interface IPoolFactory {
    function getPool(address tokenA, address tokenB, uint24 fee) external view returns (address);
    function createPool(address tokenA, address tokenB, uint24 fee) external returns (address);
}

interface IPool {
    function slot0() external view returns (uint160, int24, uint16, uint16, uint16, uint8, bool);
    function tickSpacing() external view returns (int24);
    function initialize(uint160 sqrtPriceX96) external;
    function mint(address to, int24 lower, int24 upper, uint128 amount, bytes calldata data)
        external
        returns (uint256, uint256);
}

/// Control functions of the issuer's token and of the registry behind it.
interface IIssuerToken {
    function ACCESS_CONTROLLED_REGISTRY() external view returns (address);
    function pause() external;
    function unpause() external;
}

interface IIssuerRegistry {
    function hasRole(bytes32 role, address account) external view returns (bool);
    function isBlocked(address account) external view returns (bool);
}

/// Runs against a fork of Robinhood Chain with the real USDG, Uniswap pools and stock tokens.
/// STOCK_TARGETS lists the stocks to buy as `address:poolFee`, separated by commas. It is read from
/// the environment so no stock data lives in the repository.
contract StockReceiverFactoryTest is Test {
    using stdStorage for StdStorage;

    uint256 internal constant AMOUNT = 100_000_000;
    uint256 internal constant KEEPER_FEE = 50_000;
    uint256 internal constant WINDOW = 1 hours;
    IStockQuoter internal constant QUOTER = IStockQuoter(0x33e885eD0Ec9bF04EcfB19341582aADCb4c8A9E7);

    IPoolFactory internal constant POOLS = IPoolFactory(0x1f7d7550B1b028f7571E69A784071F0205FD2EfA);

    StockRoute internal route;
    StockReceiverFactory internal factory;
    address[] internal stocks;
    uint24[] internal fees;

    address internal recipient = makeAddr("recipient");
    address internal feeRecipient = makeAddr("feeRecipient");

    function setUp() public {
        vm.createSelectFork("robinhood");
        route = StockRoutes.current();
        factory = new StockReceiverFactory(route);
        string[] memory targets = vm.envString("STOCK_TARGETS", ",");
        for (uint256 i; i < targets.length; ++i) {
            string[] memory parts = vm.split(targets[i], ":");
            stocks.push(vm.parseAddress(parts[0]));
            fees.push(uint24(vm.parseUint(parts[1])));
        }
    }

    function _purchase(uint256 index) internal returns (StockPurchase memory p) {
        (uint256 quoted,,,) = QUOTER.quoteExactInputSingle(
            IStockQuoter.QuoteParams(address(route.usdg), stocks[index], AMOUNT - KEEPER_FEE, fees[index], 0)
        );
        p = StockPurchase({
            stock: stocks[index],
            poolFee: fees[index],
            recipient: recipient,
            minStock: quoted,
            releaseAfter: block.timestamp + WINDOW,
            keeperFee: KEEPER_FEE,
            feeRecipient: feeRecipient,
            purchaseId: keccak256(abi.encode("flux-purchase", index))
        });
    }

    function _fund(StockPurchase memory p, uint256 amount) internal returns (address receiver) {
        receiver = factory.predict(p);
        deal(address(route.usdg), receiver, amount);
    }

    function _assertReleased(StockPurchase memory p, address receiver, uint256 amount) internal {
        vm.warp(p.releaseAfter);
        factory.deployAndRelease(p);
        assertEq(route.usdg.balanceOf(recipient), amount);
        assertEq(route.usdg.balanceOf(receiver), 0);
        assertEq(route.usdg.balanceOf(feeRecipient), 0);
    }

    function test_buysEveryTargetForTheRecipient() public {
        for (uint256 i; i < stocks.length; ++i) {
            StockPurchase memory p = _purchase(i);
            address receiver = _fund(p, AMOUNT);
            vm.prank(makeAddr("anyone"));
            factory.deployAndBuy(p);
            assertGe(IERC20(p.stock).balanceOf(recipient), p.minStock);
            assertEq(IERC20(p.stock).balanceOf(receiver), 0);
            assertEq(route.usdg.balanceOf(receiver), 0);
            assertEq(route.usdg.balanceOf(feeRecipient), KEEPER_FEE * (i + 1));
        }
    }

    function test_addressCommitsToEveryTerm() public {
        StockPurchase memory p = _purchase(0);
        address original = factory.predict(p);
        address attacker = makeAddr("attacker");
        for (uint256 field; field < 8; ++field) {
            StockPurchase memory c = abi.decode(abi.encode(p), (StockPurchase));
            if (field == 0) c.stock = attacker;
            if (field == 1) c.poolFee += 1;
            if (field == 2) c.recipient = attacker;
            if (field == 3) c.minStock = 0;
            if (field == 4) c.releaseAfter = 0;
            if (field == 5) c.keeperFee += 1;
            if (field == 6) c.feeRecipient = attacker;
            if (field == 7) c.purchaseId = keccak256("other");
            assertTrue(factory.predict(c) != original);
        }
    }

    function test_deployIsIdempotentAndMatchesPrediction() public {
        StockPurchase memory p = _purchase(0);
        assertEq(address(factory.deploy(p)), factory.predict(p));
        assertEq(address(factory.deploy(p)), factory.predict(p));
    }

    function test_priceBelowMinimumKeepsFundsThenReleasesThem() public {
        StockPurchase memory p = _purchase(0);
        p.minStock += 1;
        address receiver = _fund(p, AMOUNT);
        vm.expectRevert();
        factory.deployAndBuy(p);
        assertEq(route.usdg.balanceOf(receiver), AMOUNT);
        _assertReleased(p, receiver, AMOUNT);
    }

    function test_pausedStockReleasesUsdg() public {
        StockPurchase memory p = _purchase(0);
        address receiver = _fund(p, AMOUNT);
        IIssuerToken token = IIssuerToken(p.stock);
        stdstore.target(token.ACCESS_CONTROLLED_REGISTRY())
            .sig(IIssuerRegistry.hasRole.selector)
            .with_key(keccak256("TOKEN_PAUSER_ROLE"))
            .with_key(address(this))
            .checked_write(true);
        token.pause();
        vm.expectRevert();
        factory.deployAndBuy(p);
        _assertReleased(p, receiver, AMOUNT);
    }

    function test_recipientBlockedByIssuerStillGetsUsdg() public {
        StockPurchase memory p = _purchase(0);
        address receiver = _fund(p, AMOUNT);
        address registry = IIssuerToken(p.stock).ACCESS_CONTROLLED_REGISTRY();
        stdstore.target(registry).sig(IIssuerRegistry.isBlocked.selector).with_key(recipient).checked_write(true);
        vm.expectRevert();
        factory.deployAndBuy(p);
        _assertReleased(p, receiver, AMOUNT);
    }

    function test_missingPoolReleasesUsdg() public {
        StockPurchase memory p = _purchase(0);
        p.poolFee = 123;
        address receiver = _fund(p, AMOUNT);
        vm.expectRevert();
        factory.deployAndBuy(p);
        _assertReleased(p, receiver, AMOUNT);
    }

    function test_releaseIsClosedBeforeTheWindow() public {
        StockPurchase memory p = _purchase(0);
        _fund(p, AMOUNT);
        vm.warp(p.releaseAfter - 1);
        vm.expectRevert(StockReceiver.ReleaseNotOpen.selector);
        factory.deployAndRelease(p);
    }

    function test_buyStillWorksAfterTheWindow() public {
        StockPurchase memory p = _purchase(0);
        _fund(p, AMOUNT);
        vm.warp(p.releaseAfter + 1 days);
        factory.deployAndBuy(p);
        assertGe(IERC20(p.stock).balanceOf(recipient), p.minStock);
    }

    function test_secondBuyFindsNothing() public {
        StockPurchase memory p = _purchase(0);
        _fund(p, AMOUNT);
        factory.deployAndBuy(p);
        vm.expectRevert(StockReceiver.NothingToMove.selector);
        factory.deployAndBuy(p);
    }

    function test_dustBeforeArrivalCannotTriggerThePurchase() public {
        StockPurchase memory p = _purchase(0);
        _fund(p, KEEPER_FEE + 1);
        vm.expectRevert();
        factory.deployAndBuy(p);
        assertEq(route.usdg.balanceOf(feeRecipient), 0);
        _fund(p, AMOUNT);
        factory.deployAndBuy(p);
        assertGe(IERC20(p.stock).balanceOf(recipient), p.minStock);
    }

    function test_feeAboveBalanceReverts() public {
        StockPurchase memory p = _purchase(0);
        _fund(p, KEEPER_FEE);
        vm.expectRevert(StockReceiver.FeeExceedsAmount.selector);
        factory.deployAndBuy(p);
    }

    function test_drainedPoolReturnsTheRest() public {
        (uint256 index, uint24 unusedFee) = _unusedTier();
        StockPurchase memory p = _purchase(index);
        p.recipient = address(this);
        _fund(p, AMOUNT);
        factory.deployAndBuy(p);
        _openThinPool(p.stock, p.poolFee, unusedFee);

        StockPurchase memory q = _purchase(index);
        (q.poolFee, q.minStock, q.purchaseId) = (unusedFee, 1, keccak256("thin"));
        address receiver = _fund(q, AMOUNT);
        factory.deployAndBuy(q);
        assertGt(IERC20(q.stock).balanceOf(recipient), 0);
        assertGt(route.usdg.balanceOf(recipient), 0);
        assertEq(route.usdg.balanceOf(receiver), 0);
        assertEq(route.usdg.balanceOf(feeRecipient), 2 * KEEPER_FEE);
    }

    /// The first target that has no pool yet in one of the standard fee tiers.
    function _unusedTier() internal view returns (uint256, uint24) {
        uint24[4] memory tiers = [uint24(100), 500, 3000, 10000];
        for (uint256 i; i < stocks.length; ++i) {
            for (uint256 t; t < tiers.length; ++t) {
                if (POOLS.getPool(address(route.usdg), stocks[i], tiers[t]) == address(0)) return (i, tiers[t]);
            }
        }
        revert("every target has every pool");
    }

    /// Opens a pool at the market price that holds less stock than one purchase buys.
    function _openThinPool(address stock, uint24 marketFee, uint24 thinFee) internal {
        (uint160 price, int24 tick,,,,,) = IPool(POOLS.getPool(address(route.usdg), stock, marketFee)).slot0();
        IPool pool = IPool(POOLS.createPool(address(route.usdg), stock, thinFee));
        pool.initialize(price);
        // Only stock, on the side of the price that buying moves towards.
        int24 spacing = pool.tickSpacing();
        int24 base = (tick / spacing) * spacing;
        (int24 lower, int24 upper) = stock < address(route.usdg)
            ? (base + 2 * spacing, base + 4 * spacing)
            : (base - 4 * spacing, base - 2 * spacing);
        pool.mint(address(this), lower, upper, 1e13, abi.encode(stock));
    }

    function uniswapV3MintCallback(uint256 amount0, uint256 amount1, bytes calldata data) external {
        address stock = abi.decode(data, (address));
        assertTrue(IERC20(stock).transfer(msg.sender, amount0 + amount1));
    }

    /// Follows every token movement out of the receiver: the pool gets the price, the fee address its fee.
    function test_buyingOnlyPaysThePoolAndTheFee() public {
        StockPurchase memory p = _purchase(0);
        address receiver = _fund(p, AMOUNT);
        vm.recordLogs();
        factory.deployAndBuy(p);
        Vm.Log[] memory logs = vm.getRecordedLogs();
        uint256 toPool;
        uint256 toFee;
        for (uint256 i; i < logs.length; ++i) {
            if (logs[i].topics[0] != keccak256("Transfer(address,address,uint256)")) continue;
            if (address(uint160(uint256(logs[i].topics[1]))) != receiver) continue;
            assertEq(logs[i].emitter, address(route.usdg));
            uint256 value = abi.decode(logs[i].data, (uint256));
            if (address(uint160(uint256(logs[i].topics[2]))) == feeRecipient) toFee += value;
            else toPool += value;
        }
        assertEq(toFee, KEEPER_FEE);
        assertEq(toPool, AMOUNT - KEEPER_FEE);
        assertEq(IERC20(p.stock).balanceOf(recipient), p.minStock);
    }

    function test_gasOfOnePurchase() public {
        StockPurchase memory p = _purchase(0);
        _fund(p, AMOUNT);
        uint256 before = gasleft();
        factory.deployAndBuy(p);
        emit log_named_uint("deployAndBuy gas", before - gasleft());
    }
}
