import landing from "@/data/landing.json";

// Typed access to the JSON files in /data. Swap these imports for API calls
// once live figures are available; components only depend on the types below.
export type Stat = { label: string; value: string };
export type RouteSide = { amount: string; asset: string; chain: string };
export type DetailRow = { label: string; value: string };
export type Network = {
  name: string;
  role: string;
  description: string;
  assets: string[];
  details: DetailRow[];
};
export type FaqItem = { question: string; answer: string };

export type LandingData = {
  stats: Stat[];
  routePreview: { send: RouteSide; receive: RouteSide; details: DetailRow[] };
  networks: Network[];
  faq: FaqItem[];
};

export const LANDING_DATA: LandingData = landing;
