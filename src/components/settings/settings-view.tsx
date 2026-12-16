"use client";

import { useState, type FormEvent } from "react";
import { useHousehold } from "@/components/household/household-provider";
import { SignOutButton } from "@/components/household/sign-out-button";
import { Card, PageHeader } from "@/components/ui/card";
import { Button, Field, Input } from "@/components/ui/form";
import { dotClass, type Member } from "@/lib/members";
import { memberNameSchema } from "@/lib/schemas";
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
          <p className="mb-4 text-sm text-muted">Cada persona tiene un color fijo para identificar sus movimientos.</p>
          <div className="flex flex-col gap-4">
            {members.map((m) => (
              <MemberNameForm key={m.user_id} member={m} isMe={m.user_id === userId} />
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
