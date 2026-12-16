"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Field, FormError, Input, Segmented, fieldErrors } from "@/components/ui/form";
import { authErrorMessage } from "@/lib/auth-errors";
import { loginSchema, signUpSchema } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/client";

type Mode = "login" | "signup";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(
    searchParams.get("error") ? "No pudimos confirmar tu correo. El enlace puede haber vencido." : null,
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setNotice(null);

    const parsed = (mode === "login" ? loginSchema : signUpSchema).safeParse({ email, password });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    setLoading(true);
    const supabase = createClient();

    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword(parsed.data);
      if (error) {
        setFormError(authErrorMessage(error));
        setLoading(false);
        return;
      }
      router.replace("/");
      router.refresh();
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      ...parsed.data,
      options: { emailRedirectTo: `${window.location.origin}/auth/confirm?next=/bienvenida` },
    });
    setLoading(false);
    if (error) {
      setFormError(authErrorMessage(error));
      return;
    }
    if (data.session) {
      // Confirmación de correo desactivada: entra directo.
      router.replace("/bienvenida");
      router.refresh();
      return;
    }
    setNotice(`Te enviamos un correo a ${parsed.data.email}. Abre el enlace para activar tu cuenta.`);
    setPassword("");
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <Segmented
        label="Modo"
        value={mode}
        onChange={(m) => {
          setMode(m);
          setErrors({});
          setFormError(null);
          setNotice(null);
        }}
        options={[
          { value: "login", label: "Iniciar sesión" },
          { value: "signup", label: "Crear cuenta" },
        ]}
      />

      <Field label="Correo" htmlFor="email" error={errors.email}>
        <Input
          id="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={Boolean(errors.email)}
          placeholder="tu@correo.com"
        />
      </Field>

      <Field
        label="Contraseña"
        htmlFor="password"
        error={errors.password}
        hint={mode === "signup" ? "Mínimo 8 caracteres." : undefined}
      >
        <Input
          id="password"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={Boolean(errors.password)}
        />
      </Field>

      <FormError message={formError} />
      {notice ? (
        <p role="status" className="rounded-xl bg-surface-2 px-3 py-2 text-sm">
          {notice}
        </p>
      ) : null}

      <Button type="submit" loading={loading} className="mt-2">
        {mode === "login" ? "Entrar" : "Crear cuenta"}
      </Button>
    </form>
  );
}
