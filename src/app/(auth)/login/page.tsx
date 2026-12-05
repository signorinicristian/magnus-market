"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const result = await authClient.signIn.email({
        email,
        password,
        callbackURL: "/",
      });

      if (result.error) {
        setError("No pudimos iniciar sesión. Revisa tu correo y contraseña.");
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError("Ocurrió un error al iniciar sesión. Inténtalo nuevamente.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-marmol px-4 py-12">
      <section className="w-full max-w-md rounded-2xl border border-oro/50 bg-travertino/40 p-8 shadow-lg sm:p-10">
        <p className="mb-2 text-sm font-semibold uppercase tracking-[0.2em] text-purpura">
          Magnus Market
        </p>
        <h1 className="mb-2 font-display text-3xl text-purpura">
          Iniciar sesión
        </h1>
        <p className="mb-8 text-carbon/75">
          Ingresa a tu cuenta para continuar.
        </p>

        <form className="space-y-5" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-carbon" htmlFor="email">
              Correo electrónico
            </label>
            <input
              autoComplete="email"
              className="w-full rounded-lg border border-oro/50 bg-marmol px-4 py-3 text-carbon outline-none transition focus:border-purpura focus:ring-2 focus:ring-purpura/20"
              id="email"
              name="email"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-carbon" htmlFor="password">
              Contraseña
            </label>
            <input
              autoComplete="current-password"
              className="w-full rounded-lg border border-oro/50 bg-marmol px-4 py-3 text-carbon outline-none transition focus:border-purpura focus:ring-2 focus:ring-purpura/20"
              id="password"
              name="password"
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </div>

          {error ? (
            <p className="text-sm text-pompeyano" role="alert">
              {error}
            </p>
          ) : null}

          <button
            className="w-full rounded-lg border border-oro bg-purpura px-4 py-3 font-semibold text-marmol transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? "Ingresando..." : "Ingresar"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-carbon/75">
          ¿Todavía no tienes cuenta?{" "}
          <Link className="font-semibold text-purpura underline" href="/register">
            Crear cuenta
          </Link>
        </p>
      </section>
    </main>
  );
}
