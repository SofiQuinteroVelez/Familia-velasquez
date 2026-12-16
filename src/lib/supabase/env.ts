// Solo variables públicas (NEXT_PUBLIC_*). La service_role key nunca se usa en esta app.
// Se leen de forma literal para que Next pueda incrustarlas en el bundle del cliente.
export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error(
      "Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_ANON_KEY. Copia .env.example a .env.local y rellénalo.",
    );
  }
  return { url, anonKey };
}
