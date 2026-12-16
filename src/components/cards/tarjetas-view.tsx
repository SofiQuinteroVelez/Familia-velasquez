"use client";

import { useFabAction } from "@/components/nav/fab";
import { useTransactionModal } from "@/components/transactions/transaction-modal";
import { EmptyState, PageHeader } from "@/components/ui/card";
import { ListSkeleton } from "@/components/ui/skeleton";
import { useCardModal } from "./card-modal";
import { CardPanel } from "./card-panel";
import { useCardSummaries } from "./use-card-summaries";

export function TarjetasView() {
  const { cards, summaries, loading, error, reload } = useCardSummaries();
  const cardModal = useCardModal({ onSaved: reload });
  const txModal = useTransactionModal({ cards, onSaved: reload });

  useFabAction("+ Tarjeta", () => cardModal.open());

  return (
    <>
      <PageHeader title="Tarjetas" subtitle="Cortes, pagos y cupo de cada tarjeta de crédito." />

      {error ? (
        <EmptyState title="No pudimos cargar las tarjetas" hint={error} />
      ) : loading || !summaries ? (
        <ListSkeleton rows={2} />
      ) : summaries.length === 0 ? (
        <EmptyState
          title="Aún no tienen tarjetas"
          hint="Agrega una con «+ Tarjeta» para seguir sus cortes y pagos."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2 lg:items-start lg:gap-6">
          {summaries.map((data) => (
            <CardPanel
              key={data.card.id}
              data={data}
              onEdit={() => cardModal.open(data.card)}
              onNewPurchase={() => txModal.open({ mode: "new", cardId: data.card.id })}
              onEditPurchase={(tx) => txModal.open({ mode: "edit", transaction: tx })}
              onChanged={reload}
            />
          ))}
        </div>
      )}

      {cardModal.modal}
      {txModal.modal}
    </>
  );
}
