"use client";

import { useCallback, useState, type FormEvent } from "react";
import { AmountInput } from "@/components/ui/amount-input";
import { Button, Field, FormError, Input, fieldErrors } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import type { Goal } from "@/lib/data/queries";
import { goalSchema } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/client";

const EMOJI_CHOICES = ["🎯", "✈️", "🏠", "🚗", "🎓", "💍", "👶", "🐶", "💻", "🏖️", "🛟", "🎄"];

/** Estado del modal de meta (crear / editar / eliminar). */
export function useGoalModal({ onSaved }: { onSaved?: () => void } = {}) {
  const [request, setRequest] = useState<{ goal: Goal | null; session: number } | null>(null);
  const open = useCallback((goal: Goal | null = null) => setRequest({ goal, session: Date.now() }), []);
  const close = useCallback(() => setRequest(null), []);

  const modal = (
    <Modal open={request !== null} onClose={close} title={request?.goal ? "Editar meta" : "Nueva meta"}>
      {request ? (
        <GoalForm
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

function GoalForm({ goal, onDone }: { goal: Goal | null; onDone: () => void }) {
  const [name, setName] = useState(goal?.name ?? "");
  const [emoji, setEmoji] = useState(goal?.emoji ?? "🎯");
  const [target, setTarget] = useState<number | null>(goal?.target ?? null);
  const [targetDate, setTargetDate] = useState(goal?.target_date ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const parsed = goalSchema.safeParse({ name, emoji, target, target_date: targetDate || null });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    setSaving(true);
    const supabase = createClient();
    const { error } = goal
      ? await supabase.from("goals").update(parsed.data).eq("id", goal.id)
      : await supabase.from("goals").insert(parsed.data);
    setSaving(false);
    if (error) {
      setFormError("No pudimos guardar la meta. Inténtalo de nuevo.");
      return;
    }
    onDone();
  }

  async function onDelete() {
    if (!goal) return;
    if (!confirmDelete) return setConfirmDelete(true);
    setDeleting(true);
    const { error } = await createClient().from("goals").delete().eq("id", goal.id);
    setDeleting(false);
    if (error) {
      setFormError("No pudimos eliminar la meta.");
      setConfirmDelete(false);
      return;
    }
    onDone();
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <div className="grid grid-cols-[4.5rem_1fr] gap-3">
        <Field label="Emoji" htmlFor="goal-emoji" error={errors.emoji}>
          <Input
            id="goal-emoji"
            value={emoji}
            onChange={(e) => setEmoji(e.target.value)}
            className="text-center text-xl"
            aria-invalid={Boolean(errors.emoji)}
          />
        </Field>
        <Field label="Nombre" htmlFor="goal-name" error={errors.name}>
          <Input
            id="goal-name"
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej. Viaje a Cartagena"
            aria-invalid={Boolean(errors.name)}
          />
        </Field>
      </div>

      <div className="flex flex-wrap gap-1.5" aria-label="Emojis sugeridos">
        {EMOJI_CHOICES.map((e) => (
          <button
            key={e}
            type="button"
            onClick={() => setEmoji(e)}
            aria-label={`Usar ${e}`}
            className={`size-9 rounded-lg text-lg transition ${emoji === e ? "bg-surface-2 ring-1 ring-foreground/30" : "hover:bg-surface-2"}`}
          >
            {e}
          </button>
        ))}
      </div>

      <Field label="Monto objetivo" htmlFor="goal-target" error={errors.target}>
        <AmountInput id="goal-target" value={target} onChange={setTarget} invalid={Boolean(errors.target)} />
      </Field>

      <Field label="Fecha objetivo" htmlFor="goal-date" error={errors.target_date} hint="Opcional. Con fecha te decimos cuánto ahorrar al mes.">
        <Input id="goal-date" type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
      </Field>

      <FormError message={formError} />
      {confirmDelete ? <p className="text-sm text-muted">También se borrarán todos sus aportes.</p> : null}

      <div className="mt-1 flex gap-2">
        {goal ? (
          <Button type="button" variant="danger" loading={deleting} onClick={onDelete} className="shrink-0">
            {confirmDelete ? "¿Eliminar?" : "Eliminar"}
          </Button>
        ) : null}
        <Button type="submit" loading={saving} className="flex-1">
          {goal ? "Guardar cambios" : "Crear meta"}
        </Button>
      </div>
    </form>
  );
}
