import * as React from "react";
import { Outlet, Link } from "react-router";
import { Leaf, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Auth layout
 * - Modern SaaS look using orange/green palette
 * - Left brand panel + right content area for forms (login/register/etc)
 */
export default function AuthLayout() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      {/* Top glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-gradient-to-b from-orange-500/20 via-emerald-500/15 to-transparent blur-3xl"
      />

      {/* Nav */}
      <header className="relative z-10">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-tr from-orange-500 to-emerald-600 text-white shadow-sm">
              <Leaf className="h-5 w-5" />
            </div>
            <span className="font-semibold text-lg tracking-tight">
              LauraNutri
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <Link to="/">
              <Button variant="ghost" className="hover:text-foreground/90">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Voltar ao início
              </Button>
            </Link>
          </div>
        </nav>
      </header>

      {/* Content */}
      <main className="relative z-10">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 py-8 md:grid-cols-2 md:py-14">
          {/* Left marketing/brand panel */}
          <div className="flex flex-col justify-center">
            <div className="mb-6 inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1 text-sm text-foreground/80">
              Alimentação inteligente para o seu dia a dia
            </div>

            <h1 className="text-balance text-3xl font-bold leading-tight tracking-tight md:text-4xl">
              Planeje seus almoços com praticidade e consciência
            </h1>

            <p className="mt-3 max-w-prose text-foreground/70 md:text-lg">
              Crie um plano de 14 dias, estime calorias automaticamente e
              registre suas refeições com uma foto. Visual moderno, simples e
              direto, inspirado nos melhores produtos SaaS.
            </p>

            <ul className="mt-6 space-y-3 text-sm text-foreground/80">
              <li className="flex items-start gap-2">
                <span className="mt-1 inline-block h-2 w-2 rounded-full bg-emerald-500" />
                Calorias calculadas com base no cardápio do restaurante
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 inline-block h-2 w-2 rounded-full bg-orange-500" />
                Registro por foto com IA (mock no MVP, pronto para evoluir)
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 inline-block h-2 w-2 rounded-full bg-emerald-600" />
                Foco em almoço agora, preparado para jantar depois
              </li>
            </ul>
          </div>

          {/* Right form container (children) */}
          <div className="flex items-center md:justify-end">
            <div className="relative w-full max-w-md">
              <div className="absolute -inset-4 -z-10 rounded-2xl bg-gradient-to-tr from-orange-500/15 to-emerald-500/15 blur-2xl" />
              <div className="rounded-xl border bg-card p-6 text-card-foreground shadow-md sm:p-8">
                <Outlet />
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-foreground/60 md:flex-row">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-tr from-orange-500 to-emerald-600 text-white">
              <Leaf className="h-4 w-4" />
            </div>
            <span>LauraNutri</span>
            <span className="mx-2">•</span>
            <span>Feito para melhorar a sua relação com a comida</span>
          </div>
          <div className="flex items-center gap-4">
            <Link className="hover:text-foreground" to="/">
              Início
            </Link>
            <a
              className="hover:text-foreground"
              href="https://shadcn.com"
              target="_blank"
              rel="noreferrer"
            >
              shadcn/ui
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
