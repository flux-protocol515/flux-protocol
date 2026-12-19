import type { StockLogosRepository, StockRow, StocksRepository } from "@flux/db";

const MAX_BYTES = 512 * 1024;
const TIMEOUT_MS = 20_000;

/** The only places logos come from. Everything else is refused, whatever the database says. */
const ALLOWED_HOSTS = new Set(["cdn.robinhood.com", "financialmodelingprep.com"]);

type ImageType = { contentType: string; extension: string };

/** Recognises the file by its first bytes. SVG is left out because it can carry scripts. */
export function detectImage(file: Uint8Array): ImageType | null {
  const ascii = (start: number, end: number) => String.fromCharCode(...file.subarray(start, end));
  if (file[0] === 0x89 && ascii(1, 4) === "PNG") return { contentType: "image/png", extension: "png" };
  if (file[0] === 0xff && file[1] === 0xd8 && file[2] === 0xff)
    return { contentType: "image/jpeg", extension: "jpg" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP")
    return { contentType: "image/webp", extension: "webp" };
  return null;
}

export function isAllowedLogoUrl(value: string): boolean {
  const url = URL.parse(value);
  return url?.protocol === "https:" && ALLOWED_HOSTS.has(url.hostname);
}

async function download(url: string): Promise<Uint8Array> {
  if (!isAllowedLogoUrl(url)) throw new Error("Logo host is not allowed");
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`Logo host responded with ${response.status}`);
  if (Number(response.headers.get("content-length") ?? 0) > MAX_BYTES) throw new Error("Logo is too large");
  const file = new Uint8Array(await response.arrayBuffer());
  if (file.byteLength > MAX_BYTES) throw new Error("Logo is too large");
  return file;
}

async function loadLogo(url: string) {
  const file = await download(url);
  const image = detectImage(file);
  if (!image) throw new Error("Logo is not a PNG, JPEG or WebP image");
  return { file, image };
}

/** Stores the logo once, from the fallback when its own source fails. Delete `logo_path` in the database to fetch it again. */
export async function syncLogo(
  { stocks, logos }: { stocks: StocksRepository; logos: StockLogosRepository },
  row: StockRow,
  fallbackUrl: string,
): Promise<void> {
  if (row.logo_path || !row.logo_source_url) return;
  const { file, image } = await loadLogo(row.logo_source_url).catch(() => loadLogo(fallbackUrl));
  const path = `${row.token_address}.${image.extension}`;
  await logos.upload(path, file, image.contentType);
  await stocks.setLogo(row.id, { logo_path: path, logo_content_type: image.contentType });
}
