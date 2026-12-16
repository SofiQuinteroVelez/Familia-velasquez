"use client";

import { useState, type FormEvent } from "react";
import { useHousehold } from "@/components/household/household-provider";
import { SignOutButton } from "@/components/household/sign-out-button";
import { Card, PageHeader } from "@/components/ui/card";
import { Button, Field, Input } from "@/components/ui/form";
import {
  COLOR_LABEL,
  PERSON_COLORS,
  colorAvailable,
  dotClass,
  type Member,
  type PersonColor,
} from "@/lib/members";
import { memberColorSchema, memberNameSchema } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/client";

export function SettingsView() {
  const { members, household, userId } = useHousehold();
  const [copied, setCopied] = useState(false);
  const isFull = members.length >= 2;

  return (
    <>
      <PageHeader title="Ajustes" subtitle={household.name} />

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start lg:gap-6">
        <Card className="lg:row-span-2">
          <h2 className="mb-1 font-semibold">Personas del hogar</h2>
          <p className="mb-4 text-sm text-muted">
            El color identifica los movimientos de cada persona. Los colores que se confunden con el
            de la otra persona no se pueden elegir.
          </p>
          <div className="flex flex-col divide-y divide-border">
            {members.map((m) => (
              <div key={m.user_id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
                <MemberNameForm member={m} isMe={m.user_id === userId} />
                <MemberColorPicker
                  member={m}
                  otherColor={members.find((o) => o.user_id !== m.user_id)?.color}
                />
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="mb-1 font-semibold">Código de invitación</h2>
          <p className="mb-3 text-sm text-muted">
            {isFull
              ? "El hogar ya tiene a sus dos personas."
              : "Tu pareja lo usa para unirse al hogar después de crear su cuenta."}
          </p>
          <p className="rounded-xl bg-surface-2 py-3 text-center font-mono text-2xl font-semibold tracking-[0.2em]">
            {household.invite_code}
          </p>
          {!isFull ? (
            <Button
              type="button"
              variant="secondary"
              className="mt-3 w-full"
              onClick={async () => {
                await navigator.clipboard?.writeText(household.invite_code);
                setCopied(true);
              }}
            >
              {copied ? "Copiado ✓" : "Copiar código"}
            </Button>
          ) : null}
        </Card>

        <Card>
          <h2 className="font-semibold">{household.name}</h2>
          <SignOutButton className="mt-2 -ml-4" />
        </Card>
      </div>
    </>
  );
}

function MemberNameForm({ member, isMe }: { member: Member; isMe: boolean }) {
  const { refresh } = useHousehold();
  const [name, setName] = useState(member.display_name);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const dirty = name.trim() !== member.display_name;
  const inputId = `member-${member.user_id}`;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaved(false);
    const parsed = memberNameSchema.safeParse({ display_name: name });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Nombre no válido");
      return;
    }
    setError(null);
    setSaving(true);
    const { error } = await createClient()
      .from("members")
      .update(parsed.data)
      .eq("user_id", member.user_id);
    setSaving(false);
    if (error) {
      setError("No pudimos guardar el nombre.");
      return;
    }
    await refresh();
    setName(parsed.data.display_name);
    setSaved(true);
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <Field
        label={isMe ? "Tu nombre" : "Tu pareja"}
        htmlFor={inputId}
        error={error ?? undefined}
        hint={saved && !dirty ? "Guardado ✓" : undefined}
      >
        <div className="flex gap-2">
          <div className="relative flex-1">
            <span aria-hidden className={`absolute top-1/2 left-3 size-3 -translate-y-1/2 rounded-full ${dotClass[member.color]}`} />
            <Input
              id={inputId}
              value={name}
              maxLength={40}
              onChange={(e) => {
                setName(e.target.value);
                setSaved(false);
              }}
              aria-invalid={Boolean(error)}
              className="pl-8"
            />
          </div>
          <Button type="submit" variant="secondary" loading={saving} disabled={!dirty} className="shrink-0">
            Guardar
          </Button>
        </div>
      </Field>
    </form>
  );
}

function MemberColorPicker({ member, otherColor }: { member: Member; otherColor?: PersonColor }) {
  const { refresh } = useHousehold();
  const [saving, setSaving] = useState<PersonColor | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function choose(color: PersonColor) {
    if (color === member.color || saving) return;
    const parsed = memberColorSchema.safeParse({ color });
    if (!parsed.success || !colorAvailable(color, otherColor)) return;
    setSaving(color);
    setError(null);
    const { error } = await createClient()
      .from("members")
      .update(parsed.data)
      .eq("user_id", member.user_id);
    if (error) {
      setError("No pudimos cambiar el color. Inténtalo de nuevo.");
    } else {
      await refresh();
    }
    setSaving(null);
  }

  return (
    <div>
      <p className="mb-2 text-sm font-medium">Color de {member.display_name}</p>
      <div role="radiogroup" aria-label={`Color de ${member.display_name}`} className="flex flex-wrap gap-2">
        {PERSON_COLORS.map((color) => {
          const selected = member.color === color;
          const available = selected || colorAvailable(color, otherColor);
          const reason =
            color === otherColor ? "lo usa la otra persona" : "se confunde con el de la otra persona";
          return (
            <button
              key={color}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={!available || saving !== null}
              onClick={() => choose(color)}
              title={available ? COLOR_LABEL[color] : `${COLOR_LABEL[color]}: ${reason}`}
              aria-label={available ? COLOR_LABEL[color] : `${COLOR_LABEL[color]} (${reason})`}
              className={`relative flex size-10 items-center justify-center rounded-full transition ${
                selected ? "ring-2 ring-foreground ring-offset-2 ring-offset-surface" : ""
              } ${available ? "hover:scale-110" : "cursor-not-allowed opacity-25"}`}
            >
              <span aria-hidden className={`size-8 rounded-full ${dotClass[color]}`} />
              {selected ? (
                <span aria-hidden className="absolute text-sm font-bold text-white">
                  ✓
                </span>
              ) : saving === color ? (
                <span aria-hidden className="absolute size-4 animate-spin rounded-full border-2 border-white border-r-transparent" />
              ) : null}
            </button>
          );
        })}
      </div>
      {error ? (
        <p role="alert" className="mt-2 text-sm text-negative">
          {error}
        </p>
      ) : null}
    </div>
  );
}
