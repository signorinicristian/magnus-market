"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export default function Navbar() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [signOutError, setSignOutError] = useState("");

  async function handleSignOut() {
    setSignOutError("");

    try {
      const result = await authClient.signOut();
      if (result.error) {
        setSignOutError("No se pudo cerrar la sesión. Inténtalo nuevamente.");
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setSignOutError("Ocurrió un error al cerrar la sesión. Inténtalo nuevamente.");
    }
  }

  return (
    <header className="border-b border-oro/60 bg-marmol">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Link
          className="font-display text-xl font-bold text-purpura"
          href="/"
        >
          Magnus Market
        </Link>

        <nav aria-label="Navegación principal" className="flex flex-wrap gap-5">
          <Link
            className="text-sm font-medium text-purpura transition hover:text-oro"
            href="/products"
          >
            Productos
          </Link>
          <Link
            className="text-sm font-medium text-purpura transition hover:text-oro"
            href="/stores"
          >
            Tiendas
          </Link>
          <Link
            className="text-sm font-medium text-purpura transition hover:text-oro"
            href="/cart"
          >
            Carrito
          </Link>
        </nav>

        <div className="flex flex-wrap items-center gap-3">
          {isPending ? (
            <span aria-live="polite" className="text-sm text-purpura/70">
              Cargando cuenta...
            </span>
          ) : session ? (
            <>
              <span className="text-sm font-medium text-carbon">
                {session.user.name || session.user.email}
              </span>
              <button
                className="rounded-lg border border-oro px-4 py-2 text-sm font-semibold text-purpura transition hover:bg-travertino"
                onClick={handleSignOut}
                type="button"
              >
                Salir
              </button>
            </>
          ) : (
            <>
              <Link
                className="rounded-lg px-3 py-2 text-sm font-semibold text-purpura transition hover:text-oro"
                href="/login"
              >
                Ingresar
              </Link>
              <Link
                className="rounded-lg border border-oro bg-purpura px-4 py-2 text-sm font-semibold text-marmol transition hover:opacity-90"
                href="/register"
              >
                Registrarse
              </Link>
            </>
          )}
        </div>
      </div>
      {signOutError ? (
        <p className="mx-auto max-w-7xl px-4 pb-3 text-sm text-pompeyano" role="alert">
          {signOutError}
        </p>
      ) : null}
    </header>
  );
}
