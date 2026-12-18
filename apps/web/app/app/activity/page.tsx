import type { Metadata } from "next";
import { ActivityList } from "@/components/app/activity/ActivityList";
import { StatusGuide } from "@/components/app/activity/StatusGuide";
import { Columns } from "@/components/app/Columns";
import { PageHeader } from "@/components/app/PageHeader";
import { ACTIVITY } from "@/lib/content/app";

export const metadata: Metadata = { title: "Activity · FLUX App" };

export default function ActivityPage() {
  return (
    <>
      <PageHeader eyebrow={ACTIVITY.eyebrow} title={ACTIVITY.title} description={ACTIVITY.description} />
      <Columns main={<ActivityList />} aside={<StatusGuide />} />
    </>
  );
}
