# Finanzas en pareja

Web para que dos personas compartan las finanzas de su hogar: movimientos, tarjetas de crédito y metas de ahorro. Cada movimiento guarda **quién lo hizo**, y cada persona tiene un color que la identifica: al principio es morado para quien crea el hogar y naranja para quien se une, y cada una puede cambiarlo en Ajustes. No hay división de gastos ni cuentas de "quién le debe a quién".

**Stack:** Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 · Supabase (Postgres, Auth y Realtime) · zod · Vitest · Vercel.

## Funcionalidades

- **Resumen:** ingresos, gastos y lo que queda en el mes; tarjetas por pagar (con alerta amarilla cuando faltan 5 días o menos y roja si está vencido); ciclo actual de cada tarjeta; gasto por categoría y progreso de las metas.
- **Gastos:** lista por mes. Desde un modal se crean, editan y eliminan movimientos (gasto o ingreso, monto, fecha, quién, nota, categoría y medio de pago).
- **Tarjetas:** corte, pago y cupo de cada tarjeta. Muestra el ciclo actual, los extractos por pagar con el botón "Pagada ✓", las compras del ciclo y los extractos ya pagados.
- **Metas:** ahorro, porcentaje y aportes por persona. Si la meta tiene fecha, calcula cuánto ahorrar al mes.
- **Ajustes:** nombre y color de cada persona (morado, naranja, azul, turquesa, rosa o ámbar; se bloquean los colores que se confunden con el de la otra persona) y código de invitación del hogar.
- Lo que registra una persona aparece al instante en el teléfono de la otra (Supabase Realtime).

## 1. Crear el proyecto en Supabase

1. Entra a [supabase.com](https://supabase.com) y crea un proyecto nuevo. Guarda la contraseña de la base de datos.
2. En **Authentication → Sign In / Providers**, deja activado **Email**.
   - Si quieres que las personas entren sin confirmar el correo, desactiva **Confirm email**. Si lo dejas activado, el enlace del correo llevará a `/auth/confirm` y de ahí a la pantalla de bienvenida.

## 2. Correr el SQL

1. Abre **SQL Editor → New query**.
2. Pega todo el contenido de [`supabase/schema.sql`](supabase/schema.sql) y pulsa **Run**.

El script crea:
- las tablas `households`, `members`, `cards`, `transactions`, `goals` y `goal_contributions`;
- la función `my_household()` y las políticas de **RLS** para que cada persona solo vea y edite los datos de su hogar;
- las funciones `create_household` y `join_household`, que dan de alta el hogar y validan el código de invitación (máximo 2 personas por hogar);
- la configuración de Realtime para las tablas de datos.

Puedes volver a ejecutarlo sin perder datos. **Cada vez que actualices la app con cambios en `schema.sql`, vuelve a ejecutarlo antes de desplegar.**

> Para comprobar Realtime, abre **Database → Publications → supabase_realtime**. Deben aparecer `members`, `cards`, `transactions`, `goals` y `goal_contributions`.

## 3. Configurar `.env.local`

En Supabase, ve a **Project Settings → API Keys** y copia la URL del proyecto y la clave pública (**anon public**, o la **publishable key** `sb_publishable_…`, que también sirve). Luego:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-clave-publica
```

`.env.local` no se sube a Git. **Nunca uses la `service_role` key (ni una secret key) en esta app:** solo hacen falta las dos variables públicas, y la seguridad la ponen las políticas de RLS.

## 4. Correr en local

Requiere Node.js 22.12 o superior (Next pide 20.9+, pero Vitest, que corre las pruebas, pide 22.12+).

```bash
npm install
npm run dev        # http://localhost:3000
```

Otros comandos:

```bash
npm run build      # build de producción
npm run lint       # ESLint
npm test           # pruebas unitarias (Vitest)
```

Para dar de alta el hogar:
1. Crea una cuenta en `/login`, elige **Crear hogar** y copia el código de invitación.
2. Tu pareja crea su cuenta y elige **Unirme con código**.

El código también aparece en **Ajustes**.

### Regenerar los tipos de la base de datos (opcional)

[`src/types/database.ts`](src/types/database.ts) ya coincide con el SQL. Si cambias el esquema, regenéralos con la CLI de Supabase:

```bash
npx supabase login
npx supabase gen types typescript --project-id <id-del-proyecto> --schema public > src/types/database.ts
```

Al final del archivo regenerado, vuelve a agregar los alias `Tables`, `TablesInsert` y `TablesUpdate`: la CLI genera unos equivalentes con más parámetros.

## 5. Desplegar en Vercel

1. Sube el repositorio a GitHub (o GitLab o Bitbucket).
2. En [vercel.com](https://vercel.com), elige **Add New… → Project** e importa el repositorio. Vercel detecta Next.js solo.
3. En **Environment Variables**, agrega las dos variables para *Production*, *Preview* y *Development*:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Pulsa **Deploy**.

### Configurar las URLs en Supabase Auth

En **Authentication → URL Configuration**:

- **Site URL:** la URL de producción, por ejemplo `https://tu-app.vercel.app`.
- **Redirect URLs:** agrega
  - `http://localhost:3000/**` (desarrollo)
  - `https://tu-app.vercel.app/**` (producción)
  - `https://*-tu-equipo.vercel.app/**` (opcional, para los *preview deployments*)

Sin esto, el enlace del correo de confirmación redirige a una URL equivocada.

> Si cambias las variables de entorno en Vercel, vuelve a desplegar: las variables `NEXT_PUBLIC_*` quedan incluidas en el código en el momento del build.

## Estructura

```
src/
  app/
    (app)/            # Rutas protegidas con barra de navegación: /, /gastos, /tarjetas, /metas, /ajustes
    login/            # Inicio de sesión y registro
    bienvenida/       # Crear hogar o unirse con código
    auth/confirm/     # Destino del enlace de confirmación del correo
  components/         # Interfaz, organizada por sección (cards, goals, transactions, summary, settings, ui)
  lib/
    cards.ts          # Lógica de cortes, pagos y extractos (con pruebas)
    goals.ts          # Progreso de metas y ahorro mensual (con pruebas)
    dates.ts          # Fechas de solo día en America/Bogota (con pruebas)
    data/             # Consultas con Realtime
    supabase/         # Clientes de navegador, servidor y proxy
  proxy.ts            # Refresca la sesión y protege las rutas (en Next 16, el antiguo "middleware")
supabase/schema.sql   # Esquema, RLS y funciones
```

### Reglas de las tarjetas

- Una compra pertenece al extracto cuyo corte es la primera fecha de corte igual o posterior a la fecha de la compra.
- Si el día de corte no existe en un mes, se usa el último día de ese mes (corte 31 en febrero → 28 o 29).
- Si `pay_day <= cut_day`, el extracto se paga el mes siguiente al corte; si no, el mismo mes. También se limita al último día del mes.
- Un extracto está **abierto** si su corte es hoy o después, y **cerrado** si su corte ya pasó. Está **por pagar** si está cerrado, no está marcado como pagado y su total es mayor que 0.
- Todas las fechas se calculan en la zona America/Bogota.
