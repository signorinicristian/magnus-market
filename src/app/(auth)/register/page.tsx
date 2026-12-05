"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const result = await authClient.signUp.email({
        name,
        email,
        password,
        callbackURL: "/",
      });

      if (result.error) {
        setError(
          "No pudimos crear tu cuenta. Revisa los datos o prueba con otro correo.",
        );
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError("Ocurrió un error al crear la cuenta. Inténtalo nuevamente.");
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
          Crear cuenta
        </h1>
        <p className="mb-8 text-carbon/75">
          Regístrate para descubrir productos únicos.
        </p>

        <form className="space-y-5" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-carbon" htmlFor="name">
              Nombre
            </label>
            <input
              autoComplete="name"
              className="w-full rounded-lg border border-oro/50 bg-marmol px-4 py-3 text-carbon outline-none transition focus:border-purpura focus:ring-2 focus:ring-purpura/20"
              id="name"
              name="name"
              onChange={(event) => setName(event.target.value)}
              required
              type="text"
              value={name}
            />
          </div>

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
              autoComplete="new-password"
              className="w-full rounded-lg border border-oro/50 bg-marmol px-4 py-3 text-carbon outline-none transition focus:border-purpura focus:ring-2 focus:ring-purpura/20"
              id="password"
              minLength={8}
              name="password"
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
            <p className="text-xs text-carbon/70">Usa al menos 8 caracteres.</p>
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
            {isSubmitting ? "Creando cuenta..." : "Crear cuenta"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-carbon/75">
          ¿Ya tienes cuenta?{" "}
          <Link className="font-semibold text-purpura underline" href="/login">
            Iniciar sesión
          </Link>
        </p>
      </section>
    </main>
  );
}
