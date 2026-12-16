"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";

type FabAction = { id: symbol; label: string; onClick: () => void };

type FabContextValue = {
  action: FabAction | null;
  setAction: Dispatch<SetStateAction<FabAction | null>>;
};

const FabContext = createContext<FabContextValue | null>(null);

export function FabProvider({ children }: { children: ReactNode }) {
  const [action, setAction] = useState<FabAction | null>(null);
  return <FabContext value={{ action, setAction }}>{children}</FabContext>;
}

/**
 * Registra la acción del botón flotante para la pestaña actual.
 * Se limpia al salir de la pestaña (las rutas ocultas desmontan sus efectos).
 */
export function useFabAction(label: string, onClick: () => void) {
  const ctx = useContext(FabContext);
  if (!ctx) throw new Error("useFabAction debe usarse dentro de <FabProvider>");
  const { setAction } = ctx;
  const handlerRef = useRef(onClick);

  useEffect(() => {
    handlerRef.current = onClick;
  });

  useEffect(() => {
    const id = Symbol(label);
    setAction({ id, label, onClick: () => handlerRef.current() });
    // Solo se quita si sigue siendo la suya: al cambiar de pestaña, la nueva
    // puede registrar su acción antes de que la anterior limpie.
    return () => setAction((current) => (current?.id === id ? null : current));
  }, [label, setAction]);
}

/** Botón flotante (teléfono y tablet). */
export function Fab() {
  const action = useContext(FabContext)?.action;
  if (!action) return null;

  return (
    <button
      type="button"
      onClick={action.onClick}
      className="fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 rounded-full bg-accent px-5 py-3.5 text-sm font-semibold text-accent-foreground shadow-lg shadow-black/20 transition active:scale-95 md:right-[max(1rem,calc(50%-15rem))] lg:hidden"
    >
      {action.label}
    </button>
  );
}

/** La misma acción como botón principal de la barra lateral (escritorio). */
export function FabSidebarButton() {
  const action = useContext(FabContext)?.action;
  // Reserva el alto aunque no haya acción (Ajustes) para que el menú no salte.
  if (!action) return <div className="h-11" aria-hidden />;

  return (
    <button
      type="button"
      onClick={action.onClick}
      className="h-11 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-foreground transition hover:opacity-90 active:scale-[0.98]"
    >
      {action.label}
    </button>
  );
}
