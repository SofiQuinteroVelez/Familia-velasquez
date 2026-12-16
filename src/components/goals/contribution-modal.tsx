"use client";

import { useCallback, useState, type FormEvent } from "react";
import { useHousehold } from "@/components/household/household-provider";
import { PersonPicker } from "@/components/household/person-tag";
import { AmountInput } from "@/components/ui/amount-input";
import { Button, Field, FormError, Input, fieldErrors } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import type { Goal } from "@/lib/data/queries";
import { contributionSchema } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/client";

/** Estado del modal "+ Aporte". */
export function useContributionModal({ onSaved }: { onSaved?: () => void } = {}) {
  const [request, setRequest] = useState<{ goal: Goal; session: number } | null>(null);
  const open = useCallback((goal: Goal) => setRequest({ goal, session: Date.now() }), []);
  const close = useCallback(() => setRequest(null), []);

  const modal = (
    <Modal
      open={request !== null}
      onClose={close}
      title={request ? `Aporte a ${request.goal.emoji} ${request.goal.name}` : "Aporte"}
    >
      {request ? (
        <ContributionForm
          key={request.session}
          goal={request.goal}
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

function ContributionForm({ goal, onDone }: { goal: Goal; onDone: () => void }) {
  const { userId, today } = useHousehold();
  const [madeBy, setMadeBy] = useState(userId);
  const [amount, setAmount] = useState<number | null>(null);
  const [date, setDate] = useState(today);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const parsed = contributionSchema.safeParse({ made_by: madeBy, amount, date });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    setSaving(true);
    const { error } = await createClient()
      .from("goal_contributions")
      .insert({ ...parsed.data, goal_id: goal.id });
    setSaving(false);
    if (error) {
      setFormError("No pudimos guardar el aporte. Inténtalo de nuevo.");
      return;
    }
    onDone();
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <Field label="¿Quién aporta?" htmlFor="contrib-person" error={errors.made_by}>
        <PersonPicker label="Persona" value={madeBy} onChange={setMadeBy} />
      </Field>
      <Field label="Monto" htmlFor="contrib-amount" error={errors.amount}>
        <AmountInput id="contrib-amount" value={amount} onChange={setAmount} invalid={Boolean(errors.amount)} autoFocus />
      </Field>
      <Field label="Fecha" htmlFor="contrib-date" error={errors.date}>
        <Input id="contrib-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-invalid={Boolean(errors.date)} />
      </Field>
      <FormError message={formError} />
      <Button type="submit" loading={saving} className="mt-1">
        Guardar aporte
      </Button>
    </form>
  );
}
