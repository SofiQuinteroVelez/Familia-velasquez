"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Card } from "@/components/ui/card";
import { Button, Field, FormError, Input, Segmented, fieldErrors } from "@/components/ui/form";
import { createHouseholdSchema, joinHouseholdSchema } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/client";

type Mode = "create" | "join";

export function OnboardingForm() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("create");
  const [displayName, setDisplayName] = useState("");
  const [householdName, setHouseholdName] = useState("");
  const [code, setCode] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [createdCode, setCreatedCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  function goHome() {
    router.replace("/");
    router.refresh();
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const supabase = createClient();

    if (mode === "create") {
      const parsed = createHouseholdSchema.safeParse({ displayName, householdName });
      if (!parsed.success) return setErrors(fieldErrors(parsed.error.issues));
      setErrors({});
      setLoading(true);
      const { data, error } = await supabase.rpc("create_household", {
        p_display_name: parsed.data.displayName,
        p_household_name: parsed.data.householdName,
      });
      setLoading(false);
      if (error) return setFormError(error.message || "No pudimos crear el hogar.");
      setCreatedCode(data);
      return;
    }

    const parsed = joinHouseholdSchema.safeParse({ displayName, code });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error.issues));
    setErrors({});
    setLoading(true);
    const { error } = await supabase.rpc("join_household", {
      p_display_name: parsed.data.displayName,
      p_code: parsed.data.code,
    });
    if (error) {
      setLoading(false);
      return setFormError(error.message || "No pudimos unirte al hogar.");
    }
    goHome();
  }

  if (createdCode) {
    return (
      <Card className="flex flex-col gap-4">
        <div>
          <p className="font-semibold">¡Hogar creado!</p>
          <p className="mt-1 text-sm text-muted">
            Comparte este código con tu pareja. Lo necesita para unirse después de crear su
            cuenta. También lo encuentras en Ajustes.
          </p>
        </div>
        <p className="rounded-xl bg-surface-2 py-4 text-center font-mono text-3xl font-semibold tracking-[0.2em]">
          {createdCode}
        </p>
        <Button
          type="button"
          variant="secondary"
          onClick={async () => {
            await navigator.clipboard?.writeText(createdCode);
            setCopied(true);
          }}
        >
          {copied ? "Copiado ✓" : "Copiar código"}
        </Button>
        <Button type="button" onClick={goHome}>
          Continuar
        </Button>
      </Card>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <Segmented
        label="Opción"
        value={mode}
        onChange={(m) => {
          setMode(m);
          setErrors({});
          setFormError(null);
        }}
        options={[
          { value: "create", label: "Crear hogar" },
          { value: "join", label: "Unirme con código" },
        ]}
      />

      <Field label="Tu nombre" htmlFor="displayName" error={errors.displayName}>
        <Input
          id="displayName"
          autoComplete="given-name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          aria-invalid={Boolean(errors.displayName)}
          placeholder="Como quieres que te vea tu pareja"
        />
      </Field>

      {mode === "create" ? (
        <Field
          label="Nombre del hogar"
          htmlFor="householdName"
          error={errors.householdName}
          hint="Opcional. Por defecto, «Nuestro hogar»."
        >
          <Input
            id="householdName"
            value={householdName}
            onChange={(e) => setHouseholdName(e.target.value)}
            aria-invalid={Boolean(errors.householdName)}
            placeholder="Nuestro hogar"
          />
        </Field>
      ) : (
        <Field label="Código de invitación" htmlFor="code" error={errors.code}>
          <Input
            id="code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            aria-invalid={Boolean(errors.code)}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            placeholder="ABCD2345"
            className="font-mono tracking-widest"
          />
        </Field>
      )}

      <FormError message={formError} />

      <Button type="submit" loading={loading} className="mt-2">
        {mode === "create" ? "Crear hogar" : "Unirme"}
      </Button>
    </form>
  );
}
