import { Columns } from "@/components/app/Columns";
import { PageHeader } from "@/components/app/PageHeader";
import { TransferForm } from "@/components/app/transfer/TransferForm";
import { TransferGuide } from "@/components/app/transfer/TransferGuide";
import { TRANSFER } from "@/lib/content/app";

export default function TransferPage() {
  return (
    <>
      <PageHeader eyebrow={TRANSFER.eyebrow} title={TRANSFER.title} description={TRANSFER.description} />
      <Columns main={<TransferForm />} aside={<TransferGuide />} />
    </>
  );
}
