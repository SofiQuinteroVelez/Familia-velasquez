"use client";

import { useCallback, useState, type FormEvent } from "react";
import { useHousehold } from "@/components/household/household-provider";
import { PersonPicker } from "@/components/household/person-tag";
import { AmountInput } from "@/components/ui/amount-input";
import { Button, Field, FormError, Input, fieldErrors } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { payDateFor, statementCutFor } from "@/lib/cards";
import type { CardRow } from "@/lib/data/queries";
import { formatDay } from "@/lib/dates";
import { cardSchema } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/client";

/** Estado del modal de tarjeta (crear / editar / eliminar). */
export function useCardModal({ onSaved }: { onSaved?: () => void } = {}) {
  const [request, setRequest] = useState<{ card: CardRow | null; session: number } | null>(null);

  const open = useCallback((card: CardRow | null = null) => {
    setRequest({ card, session: Date.now() });
  }, []);
  const close = useCallback(() => setRequest(null), []);

  const modal = (
    <Modal open={request !== null} onClose={close} title={request?.card ? "Editar tarjeta" : "Nueva tarjeta"}>
      {request ? (
        <CardForm
          key={request.session}
          card={request.card}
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

const toDay = (text: string) => (text.trim() === "" ? null : Number(text));

function CardForm({ card, onDone }: { card: CardRow | null; onDone: () => void }) {
  const { userId, today } = useHousehold();
  const [name, setName] = useState(card?.name ?? "");
  const [holder, setHolder] = useState(card?.holder ?? userId);
  const [cutDay, setCutDay] = useState(card ? String(card.cut_day) : "");
  const [payDay, setPayDay] = useState(card ? String(card.pay_day) : "");
  const [limit, setLimit] = useState<number | null>(card?.credit_limit ?? null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const preview = (() => {
    const cut = toDay(cutDay);
    const pay = toDay(payDay);
    if (!cut || !pay || cut < 1 || cut > 31 || pay < 1 || pay > 31) return null;
    const nextCut = statementCutFor(today, cut);
    return { cut: nextCut, pay: payDateFor(nextCut, { cut_day: cut, pay_day: pay }) };
  })();

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const parsed = cardSchema.safeParse({
      name,
      holder,
      cut_day: toDay(cutDay),
      pay_day: toDay(payDay),
      credit_limit: limit,
    });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    setSaving(true);
    const supabase = createClient();
    const { error } = card
      ? await supabase.from("cards").update(parsed.data).eq("id", card.id)
      : await supabase.from("cards").insert(parsed.data);
    setSaving(false);
    if (error) {
      setFormError("No pudimos guardar la tarjeta. Inténtalo de nuevo.");
      return;
    }
    onDone();
  }

  async function onDelete() {
    if (!card) return;
    if (!confirmDelete) return setConfirmDelete(true);
    setDeleting(true);
    const { error } = await createClient().from("cards").delete().eq("id", card.id);
    setDeleting(false);
    if (error) {
      setFormError("No pudimos eliminar la tarjeta.");
      setConfirmDelete(false);
      return;
    }
    onDone();
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <Field label="Nombre" htmlFor="card-name" error={errors.name}>
        <Input
          id="card-name"
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ej. Visa Bancolombia"
          aria-invalid={Boolean(errors.name)}
        />
      </Field>

      <Field label="Titular" htmlFor="card-holder" error={errors.holder}>
        <PersonPicker label="Titular" value={holder} onChange={setHolder} />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Día de corte" htmlFor="card-cut" error={errors.cut_day}>
          <Input
            id="card-cut"
            inputMode="numeric"
            value={cutDay}
            onChange={(e) => setCutDay(e.target.value.replace(/\D/g, "").slice(0, 2))}
            placeholder="30"
            aria-invalid={Boolean(errors.cut_day)}
          />
        </Field>
        <Field label="Día de pago" htmlFor="card-pay" error={errors.pay_day}>
          <Input
            id="card-pay"
            inputMode="numeric"
            value={payDay}
            onChange={(e) => setPayDay(e.target.value.replace(/\D/g, "").slice(0, 2))}
            placeholder="15"
            aria-invalid={Boolean(errors.pay_day)}
          />
        </Field>
      </div>

      {preview ? (
        <p className="-mt-2 text-sm text-muted">
          Próximo corte: {formatDay(preview.cut)} · se paga el {formatDay(preview.pay)}
        </p>
      ) : null}

      <Field label="Cupo" htmlFor="card-limit" error={errors.credit_limit} hint="Opcional.">
        <AmountInput id="card-limit" value={limit} onChange={setLimit} invalid={Boolean(errors.credit_limit)} />
      </Field>

      <FormError message={formError} />
      {confirmDelete ? (
        <p className="text-sm text-muted">
          Las compras de esta tarjeta se conservan como efectivo/débito.
        </p>
      ) : null}

      <div className="mt-1 flex gap-2">
        {card ? (
          <Button type="button" variant="danger" loading={deleting} onClick={onDelete} className="shrink-0">
            {confirmDelete ? "¿Eliminar?" : "Eliminar"}
          </Button>
        ) : null}
        <Button type="submit" loading={saving} className="flex-1">
          {card ? "Guardar cambios" : "Crear tarjeta"}
        </Button>
      </div>
    </form>
  );
}
