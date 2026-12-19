import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/app/PageHeader";
import { StocksView } from "@/components/app/stocks/StocksView";
import { STOCKS } from "@/lib/content/stocks";

export const metadata: Metadata = { title: "Stocks · FLUX App" };

export default function StocksPage() {
  return (
    <>
      <PageHeader eyebrow={STOCKS.eyebrow} title={STOCKS.title} description={STOCKS.description} />
      <Suspense>
        <StocksView />
      </Suspense>
    </>
  );
}
