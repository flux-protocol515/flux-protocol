import type { Metadata } from "next";
import { StatusGuide } from "@/components/app/activity/StatusGuide";
import { TransactionDetail } from "@/components/app/activity/TransactionDetail";
import { Columns } from "@/components/app/Columns";
import { PageHeader } from "@/components/app/PageHeader";
import { TRANSACTION_DETAIL } from "@/lib/content/app";

export const metadata: Metadata = { title: "Transfer · FLUX App" };

export default async function TransactionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <>
      <PageHeader
        eyebrow={TRANSACTION_DETAIL.eyebrow}
        title={TRANSACTION_DETAIL.title}
        description={TRANSACTION_DETAIL.description}
      />
      <Columns main={<TransactionDetail id={id} />} aside={<StatusGuide />} />
    </>
  );
}
