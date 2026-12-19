import type { StockLogosRepository, StockRow, StocksRepository } from "@flux/db";
import { afterEach, describe, expect, it, vi } from "vitest";
import { detectImage, isAllowedLogoUrl, syncLogo } from "./stock-logo";

const bytes = (text: string) => new TextEncoder().encode(text);

describe("stock logos", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("recognises images by content and refuses SVG and HTML", () => {
    expect(detectImage(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))?.extension).toBe("png");
    expect(detectImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))?.extension).toBe("jpg");
    expect(detectImage(bytes("RIFF0000WEBP"))?.extension).toBe("webp");
    expect(detectImage(bytes("<svg></svg>"))).toBeNull();
    expect(detectImage(bytes("<html>"))).toBeNull();
  });

  it("only downloads from the known image hosts over https", () => {
    expect(isAllowedLogoUrl("https://financialmodelingprep.com/a.png")).toBe(true);
    expect(isAllowedLogoUrl("https://cdn.robinhood.com/a.png")).toBe(true);
    expect(isAllowedLogoUrl("https://cdn.robinhood.com.example.org/a.png")).toBe(false);
    expect(isAllowedLogoUrl("http://financialmodelingprep.com/a.png")).toBe(false);
    expect(isAllowedLogoUrl("https://127.0.0.1/a.png")).toBe(false);
    expect(isAllowedLogoUrl("nonsense")).toBe(false);
  });

  it("uses the fallback when the first source fails", async () => {
    const asked: string[] = [];
    vi.stubGlobal("fetch", (url: string) => {
      asked.push(new URL(url).hostname);
      const found = url.includes("financialmodelingprep");
      return Promise.resolve(
        found ? new Response(new Uint8Array([0x89, 0x50, 0x4e, 0x47])) : new Response(null, { status: 404 }),
      );
    });
    const upload = vi.fn(() => Promise.resolve());
    const setLogo = vi.fn(() => Promise.resolve());
    const repositories = {
      stocks: { setLogo } as unknown as StocksRepository,
      logos: { upload } as unknown as StockLogosRepository,
    };
    const row = { id: "1", token_address: "0xab", logo_source_url: "https://cdn.robinhood.com/a.png" };
    await syncLogo(repositories, row as StockRow, "https://financialmodelingprep.com/a.png");
    expect(asked).toEqual(["cdn.robinhood.com", "financialmodelingprep.com"]);
    expect(setLogo).toHaveBeenCalledWith("1", { logo_path: "0xab.png", logo_content_type: "image/png" });
  });
});
