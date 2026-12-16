"use client";

import { useEffect } from "react";

/**
 * Error inesperado en cualquier pantalla (incluido el layout de la app).
 * En producción Next oculta el mensaje real de los errores del servidor.
 */
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4 py-10 text-center">
      <p className="text-4xl" aria-hidden>
        😕
      </p>
      <h1 className="mt-4 text-xl font-semibold">Algo salió mal</h1>
      <p className="mt-2 text-sm text-muted">
        No pudimos cargar tus datos. Revisa tu conexión e inténtalo de nuevo. Si sigue pasando,
        puede que falte actualizar la base de datos (supabase/schema.sql).
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-6 h-11 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-foreground transition hover:opacity-90"
      >
        Reintentar
      </button>
    </main>
  );
}
