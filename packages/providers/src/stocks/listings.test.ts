import { expect, it } from "vitest";
import { indexListings } from "./listings";

const NASDAQ_FILE = `Symbol|Security Name|Test Issue
AAA|First|N
ZZZ|Test stock|Y
File Creation Time: 1219202618:00||`;
const OTHER_FILE = `ACT Symbol|Security Name|Exchange|Test Issue
BBB|Second|N|N
CCC|Third|P|N
DDD|Unknown exchange|?|N
File Creation Time: 1219202618:00|||`;

it("names the exchange of every real listing", () => {
  expect([...indexListings([NASDAQ_FILE, OTHER_FILE])]).toEqual([
    ["AAA", "NASDAQ:AAA"],
    ["BBB", "NYSE:BBB"],
    ["CCC", "AMEX:CCC"],
  ]);
});
