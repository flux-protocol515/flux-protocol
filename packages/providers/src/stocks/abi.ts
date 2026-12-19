import { parseAbi } from "viem";

export const stockTokenAbi = parseAbi([
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function uiMultiplier() view returns (uint256)",
  "function paused() view returns (bool)",
]);

export const poolFactoryAbi = parseAbi([
  "function getPool(address tokenA, address tokenB, uint24 fee) view returns (address)",
]);

export const poolAbi = parseAbi([
  "function token0() view returns (address)",
  "function slot0() view returns (uint160 sqrtPriceX96, int24 tick, uint16 observationIndex, uint16 observationCardinality, uint16 observationCardinalityNext, uint8 feeProtocol, bool unlocked)",
  "function observe(uint32[] secondsAgos) view returns (int56[] tickCumulatives, uint160[] secondsPerLiquidity)",
]);

export const priceFeedAbi = parseAbi([
  "function decimals() view returns (uint8)",
  "function latestRoundData() view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)",
]);

const purchaseTuple =
  "(address stock, uint24 poolFee, address recipient, uint256 minStock, uint256 releaseAfter, uint256 keeperFee, address feeRecipient, bytes32 purchaseId)";

export const stockReceiverFactoryAbi = parseAbi([
  `function predict(${purchaseTuple} p) view returns (address)`,
  `function deployAndBuy(${purchaseTuple} p)`,
  `function deployAndRelease(${purchaseTuple} p)`,
]);

export const stockReceiverEventsAbi = parseAbi([
  "event Bought(uint256 usdgIn, uint256 stockOut, address indexed stock, address indexed recipient)",
  "event Released(uint256 amount, address indexed recipient)",
]);

export const sellRouterAbi = parseAbi([
  "function sellAndBridge(address stock, uint24 poolFee, uint256 stockAmount, uint256 minUsdgOut, uint32 destinationChainId, bytes32 forwarder) returns (uint256)",
  "function sellAndBridgeWithPermit(address stock, uint24 poolFee, uint256 stockAmount, uint256 minUsdgOut, uint32 destinationChainId, bytes32 forwarder, uint256 deadline, uint8 v, bytes32 r, bytes32 s) returns (uint256)",
]);
