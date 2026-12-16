"use client";

import { useMemo } from "react";
import { useHousehold } from "@/components/household/household-provider";
import { useFabAction } from "@/components/nav/fab";
import { EmptyState, PageHeader } from "@/components/ui/card";
import { ListSkeleton } from "@/components/ui/skeleton";
import { useGoals } from "@/lib/data/queries";
import { goalProgress } from "@/lib/goals";
import { useContributionModal } from "./contribution-modal";
import { GoalCard } from "./goal-card";
import { useGoalModal } from "./goal-modal";

export function MetasView() {
  const { today } = useHousehold();
  const { data, loading, error, reload } = useGoals();
  const goalModal = useGoalModal({ onSaved: reload });
  const contributionModal = useContributionModal({ onSaved: reload });

  useFabAction("+ Meta", () => goalModal.open());

  const items = useMemo(() => {
    if (!data) return undefined;
    return data.goals.map((goal) => ({
      goal,
      progress: goalProgress(goal, data.contributions, today),
      // Los aportes ya vienen del más reciente al más antiguo.
      recent: data.contributions.filter((c) => c.goal_id === goal.id).slice(0, 4),
    }));
  }, [data, today]);

  return (
    <>
      <PageHeader title="Metas" subtitle="Lo que están ahorrando juntos." />

      {error ? (
        <EmptyState title="No pudimos cargar las metas" hint={error} />
      ) : loading || !items ? (
        <ListSkeleton rows={2} />
      ) : items.length === 0 ? (
        <EmptyState title="Aún no tienen metas" hint="Crea una con «+ Meta»: un viaje, un fondo de emergencia…" />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2 lg:items-start lg:gap-6">
          {items.map(({ goal, progress, recent }) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              progress={progress}
              recent={recent}
              onEdit={() => goalModal.open(goal)}
              onContribute={() => contributionModal.open(goal)}
              onChanged={reload}
            />
          ))}
        </div>
      )}

      {goalModal.modal}
      {contributionModal.modal}
    </>
  );
}
