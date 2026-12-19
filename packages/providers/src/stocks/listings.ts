import { fetchText } from "./fetch-json";

/** Exchange codes of the directory, as the names charts use. Arca listings appear under AMEX there. */
const EXCHANGES: Record<string, string> = { N: "NYSE", A: "AMEX", P: "AMEX", Z: "CBOE" };
const NASDAQ = "NASDAQ";

/** Rows of a pipe-separated file by column name. The last line holds the file date, not a stock. */
function parseRows(file: string): Map<string, string>[] {
  const [header = "", ...lines] = file.trim().split(/\r?\n/);
  const columns = header.split("|");
  return lines
    .filter((line) => line.split("|").length === columns.length && !line.startsWith("File Creation Time"))
    .map((line) => new Map(line.split("|").map((cell, index) => [columns[index] ?? "", cell.trim()])));
}

/** `EXCHANGE:TICKER` by ticker. Only the file for other exchanges has an exchange column. */
export function indexListings(files: readonly string[]): Map<string, string> {
  const listings = new Map<string, string>();
  for (const row of files.flatMap(parseRows)) {
    const symbol = row.get("Symbol") ?? row.get("ACT Symbol");
    const code = row.get("Exchange");
    const exchange = code === undefined ? NASDAQ : EXCHANGES[code];
    if (symbol && exchange && row.get("Test Issue") === "N") listings.set(symbol, `${exchange}:${symbol}`);
  }
  return listings;
}

/** Where US stocks are listed, from the official directory of the exchanges. */
export async function fetchListings(urls: readonly string[]): Promise<Map<string, string>> {
  return indexListings(await Promise.all(urls.map(fetchText)));
}
