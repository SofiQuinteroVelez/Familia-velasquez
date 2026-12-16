"use client";

import { useCallback, useState, type FormEvent } from "react";
import { useHousehold } from "@/components/household/household-provider";
import { PersonPicker } from "@/components/household/person-tag";
import { AmountInput } from "@/components/ui/amount-input";
import { Button, Field, FormError, Input, Segmented, Select, fieldErrors } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { CATEGORIES, CATEGORY_EMOJI, isCategory, type Category } from "@/lib/categories";
import type { CardRow, Transaction } from "@/lib/data/queries";
import { transactionSchema } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/client";

type Kind = "gasto" | "ingreso";

export type TransactionModalRequest =
  | { mode: "new"; cardId?: string; kind?: Kind }
  | { mode: "edit"; transaction: Transaction };

/**
 * Estado del modal de movimiento. Devuelve funciones para abrirlo y el
 * elemento a renderizar en la página.
 */
export function useTransactionModal({
  cards,
  onSaved,
}: {
  cards: CardRow[];
  onSaved?: () => void;
}) {
  const [request, setRequest] = useState<(TransactionModalRequest & { session: number }) | null>(null);

  const open = useCallback((req: TransactionModalRequest) => {
    setRequest({ ...req, session: Date.now() });
  }, []);
  const close = useCallback(() => setRequest(null), []);

  const modal = (
    <Modal
      open={request !== null}
      onClose={close}
      title={request?.mode === "edit" ? "Editar movimiento" : "Nuevo movimiento"}
    >
      {request ? (
        <TransactionForm
          key={request.session}
          request={request}
          cards={cards}
          onDone={() => {
            close();
            onSaved?.();
          }}
        />
      ) : null}
    </Modal>
  );

  return { open, modal };
}

function TransactionForm({
  request,
  cards,
  onDone,
}: {
  request: TransactionModalRequest;
  cards: CardRow[];
  onDone: () => void;
}) {
  const { userId, today } = useHousehold();
  const editing = request.mode === "edit" ? request.transaction : null;
  const presetCard =
    request.mode === "new" && request.cardId ? cards.find((c) => c.id === request.cardId) : undefined;

  const [kind, setKind] = useState<Kind>(
    editing?.kind ?? (request.mode === "new" ? (request.kind ?? "gasto") : "gasto"),
  );
  const [amount, setAmount] = useState<number | null>(editing?.amount ?? null);
  const [date, setDate] = useState(editing?.date ?? today);
  const [madeBy, setMadeBy] = useState(editing?.made_by ?? presetCard?.holder ?? userId);
  const [note, setNote] = useState(editing?.note ?? "");
  const [category, setCategory] = useState<Category | null>(
    isCategory(editing?.category) ? editing.category : null,
  );
  const [cardId, setCardId] = useState<string | null>(editing?.card_id ?? presetCard?.id ?? null);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  function chooseCard(id: string) {
    const card = cards.find((c) => c.id === id);
    setCardId(card ? card.id : null);
    if (card) setMadeBy(card.holder);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const parsed = transactionSchema.safeParse({
      kind,
      amount,
      date,
      made_by: madeBy,
      note,
      category,
      card_id: cardId,
    });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    setSaving(true);
    const supabase = createClient();
    const { error } = editing
      ? await supabase.from("transactions").update(parsed.data).eq("id", editing.id)
      : await supabase.from("transactions").insert(parsed.data);
    setSaving(false);
    if (error) {
      setFormError("No pudimos guardar el movimiento. Revisa tu conexión e inténtalo de nuevo.");
      return;
    }
    onDone();
  }

  async function onDelete() {
    if (!editing) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setDeleting(true);
    const { error } = await createClient().from("transactions").delete().eq("id", editing.id);
    setDeleting(false);
    if (error) {
      setFormError("No pudimos eliminar el movimiento.");
      setConfirmDelete(false);
      return;
    }
    onDone();
  }

  const isExpense = kind === "gasto";

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <Segmented
        label="Tipo"
        value={kind}
        onChange={setKind}
        options={[
          { value: "gasto", label: "Gasto" },
          { value: "ingreso", label: "Ingreso" },
        ]}
      />

      <Field label="Monto" htmlFor="tx-amount" error={errors.amount}>
        <AmountInput
          id="tx-amount"
          value={amount}
          onChange={setAmount}
          invalid={Boolean(errors.amount)}
          autoFocus={!editing}
        />
      </Field>

      {isExpense ? (
        <Field label="Medio de pago" htmlFor="tx-card" error={errors.card_id}>
          <Select id="tx-card" value={cardId ?? ""} onChange={(e) => chooseCard(e.target.value)}>
            <option value="">Efectivo / débito</option>
            {cards.map((card) => (
              <option key={card.id} value={card.id}>
                💳 {card.name}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}

      <Field label={isExpense ? "¿Quién lo hizo?" : "¿Quién lo recibió?"} htmlFor="tx-person" error={errors.made_by}>
        <PersonPicker label="Persona" value={madeBy} onChange={setMadeBy} />
      </Field>

      {isExpense ? (
        <Field label="Categoría" htmlFor="tx-category" error={errors.category}>
          <div id="tx-category" role="radiogroup" aria-label="Categoría" className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={category === c}
                onClick={() => setCategory(c)}
                className={`rounded-full border px-3 py-1.5 text-sm transition ${
                  category === c ? "border-foreground/40 bg-surface-2 font-medium" : "border-border text-muted"
                }`}
              >
                {CATEGORY_EMOJI[c]} {c}
              </button>
            ))}
          </div>
        </Field>
      ) : null}

      <div className="grid grid-cols-2 gap-3">
        <Field label="Fecha" htmlFor="tx-date" error={errors.date}>
          <Input id="tx-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-invalid={Boolean(errors.date)} />
        </Field>
        <Field label="Nota" htmlFor="tx-note" error={errors.note}>
          <Input
            id="tx-note"
            value={note}
            maxLength={120}
            onChange={(e) => setNote(e.target.value)}
            placeholder={isExpense ? "Ej. Almuerzo" : "Ej. Salario"}
          />
        </Field>
      </div>

      <FormError message={formError} />

      <div className="mt-1 flex gap-2">
        {editing ? (
          <Button type="button" variant="danger" loading={deleting} onClick={onDelete} className="shrink-0">
            {confirmDelete ? "¿Eliminar?" : "Eliminar"}
          </Button>
        ) : null}
        <Button type="submit" loading={saving} className="flex-1">
          {editing ? "Guardar cambios" : "Guardar"}
        </Button>
      </div>
    </form>
  );
}
