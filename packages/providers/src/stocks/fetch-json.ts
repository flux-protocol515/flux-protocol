const TIMEOUT_MS = 30_000;

async function fetchOk(url: string, accept: string): Promise<Response> {
  const response = await fetch(url, { headers: { accept }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`${new URL(url).host} responded with ${response.status}`);
  return response;
}

export async function fetchJson(url: string): Promise<unknown> {
  return (await fetchOk(url, "application/json")).json();
}

export async function fetchText(url: string): Promise<string> {
  return (await fetchOk(url, "text/plain")).text();
}
