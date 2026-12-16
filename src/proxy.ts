import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  // Sin las variables de Supabase la app no puede funcionar: en vez de un
  // "Internal Server Error" genérico, se explica qué falta (sin exponer valores).
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return new NextResponse(
      "Configuración incompleta: faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_ANON_KEY.\n" +
        "Agrégalas en Vercel → Settings → Environment Variables y vuelve a desplegar.",
      { status: 500, headers: { "content-type": "text/plain; charset=utf-8" } },
    );
  }
  return updateSession(request);
}

export const config = {
  matcher: [
    // Todo salvo archivos estáticos e imágenes.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|webmanifest)$).*)",
  ],
};
