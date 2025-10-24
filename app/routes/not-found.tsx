import * as React from "react";
import { Link, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import {
  Leaf,
  SearchX,
  ArrowLeft,
  Home,
  Calendar,
  LogIn,
  Utensils,
} from "lucide-react";

export default function NotFound() {
  const nav = useNavigate();

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background px-4 text-foreground">
      {/* Top glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[360px] bg-gradient-to-b from-orange-500/20 via-emerald-500/15 to-transparent blur-3xl"
      />

      <div className="relative z-10 mx-auto w-full max-w-2xl text-center">
        <div className="mx-auto mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-tr from-orange-500 to-emerald-600 text-white shadow-sm">
          <SearchX className="h-6 w-6" />
        </div>

        <div className="mb-3 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs text-foreground/80">
          <Leaf className="h-4 w-4 text-emerald-600" />
          LauraNutri
        </div>

        <h1 className="text-balance text-3xl font-bold tracking-tight md:text-4xl">
          Página não encontrada
        </h1>
        <p className="mt-3 text-foreground/70 md:text-lg">
          O link pode estar incorreto ou a página foi movida. Selecione um
          caminho abaixo para continuar.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button
            variant="outline"
            onClick={() => nav(-1)}
            className="border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Voltar
          </Button>

          <Link to="/">
            <Button className="bg-gradient-to-tr from-orange-500 to-emerald-600 text-white hover:opacity-95">
              <Home className="mr-2 h-4 w-4" />
              Início
            </Button>
          </Link>
        </div>

        {/* Sugestões rápidas */}
        <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <QuickLink
            to="/app/user/plan"
            title="Planner do Usuário"
            desc="Monte seu plano de 14 dias."
            icon={<Calendar className="h-4 w-4" />}
            accent="from-emerald-500 to-emerald-600"
          />
          <QuickLink
            to="/app/restaurant/dashboard"
            title="Painel do Restaurante"
            desc="Veja a demanda prevista."
            icon={<Utensils className="h-4 w-4" />}
            accent="from-orange-500 to-orange-600"
          />
          <QuickLink
            to="/auth/login"
            title="Entrar"
            desc="Acesse sua conta."
            icon={<LogIn className="h-4 w-4" />}
            accent="from-emerald-500 to-orange-500"
          />
        </div>
      </div>
    </div>
  );
}

function QuickLink({
  to,
  title,
  desc,
  icon,
  accent = "from-emerald-500 to-emerald-600",
}: {
  to: string;
  title: string;
  desc: string;
  icon: React.ReactNode;
  accent?: string;
}) {
  return (
    <Link
      to={to}
      className="group relative block rounded-xl border bg-card p-4 text-left shadow-sm transition-colors hover:bg-muted/50"
    >
      <div
        className={`mb-3 h-1.5 w-12 rounded-full bg-gradient-to-tr ${accent}`}
      />
      <div className="mb-1 flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-muted/60 text-foreground">
          {icon}
        </div>
        <div className="font-medium">{title}</div>
      </div>
      <p className="text-sm text-foreground/70">{desc}</p>
    </Link>
  );
}
