import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Panel } from "@/components/ui/Panel";
import { ACTIVITY } from "@/lib/content/app";
import { APP_HOME } from "@/lib/content/navigation";

/** Transfer history. Shows the empty state until the transactions API is available. */
export function ActivityList() {
  return (
    <Panel eyebrow="History" title="Your transfers">
      <EmptyState
        title={ACTIVITY.emptyTitle}
        description={ACTIVITY.emptyDescription}
        action={<ButtonLink href={APP_HOME} variant="secondary">{ACTIVITY.emptyAction}</ButtonLink>}
      />
    </Panel>
  );
}
