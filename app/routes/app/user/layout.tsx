import * as React from "react";
import { Outlet, Link, useLocation } from "react-router";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Calendar, History, Camera, Leaf } from "lucide-react";

/**
 * Layout da área do Usuário.
 * - Header simples com CTA rápido para Planner, Histórico e Registro por foto.
 * - Banner informativo: foco em almoço no MVP, jantar em breve.
 * - Outlet para renderizar as páginas filhas.
 *
 * Observação: O AppLayout já possui o header global e a subnav.
 * Este layout adiciona um contexto visual para a área do usuário e CTAs úteis,
 * especialmente úteis em mobile.
 */
export default function UserLayout() {
  const { pathname } = useLocation();

  const isPlanner = pathname.startsWith("/app/user/plan");
  const isHistory = pathname.startsWith("/app/user/history");
  const isLog = pathname.startsWith("/app/user/log");

  return (
    <div className="space-y-6">
      {/* Header da área do usuário */}
      <section className="rounded-xl border bg-card p-4 text-card-foreground shadow-sm md:p-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs text-foreground/80">
              <Leaf className="h-4 w-4 text-emerald-600" />
              LauraNutri • Usuário
            </div>
            <h1 className="text-xl font-semibold tracking-tight md:text-2xl">
              Seu espaço de alimentação
            </h1>
            <p className="mt-1 text-sm text-foreground/70">
              Planeje seus almoços por 14 dias, registre com foto e acompanhe
              seu progresso.
            </p>
          </div>

          {/* Ações rápidas */}
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/app/user/plan">
              <Button
                variant={isPlanner ? "default" : "outline"}
                className={
                  isPlanner
                    ? "bg-gradient-to-tr from-orange-500 to-emerald-600 text-white hover:opacity-95"
                    : "border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
                }
              >
                <Calendar className="mr-2 h-4 w-4" />
                Planner
              </Button>
            </Link>
            <Link to="/app/user/history">
              <Button
                variant={isHistory ? "default" : "outline"}
                className={
                  isHistory
                    ? "bg-gradient-to-tr from-orange-500 to-emerald-600 text-white hover:opacity-95"
                    : "border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
                }
              >
                <History className="mr-2 h-4 w-4" />
                Histórico
              </Button>
            </Link>
            <Link to="/app/user/log">
              <Button
                variant={isLog ? "default" : "outline"}
                className={
                  isLog
                    ? "bg-gradient-to-tr from-orange-500 to-emerald-600 text-white hover:opacity-95"
                    : "border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
                }
              >
                <Camera className="mr-2 h-4 w-4" />
                Registrar refeição
              </Button>
            </Link>
          </div>
        </div>

        <Separator className="my-4" />

        {/* Banner informativo: período (almoço no MVP) */}
        <div className="flex flex-col items-start justify-between gap-3 md:flex-row md:items-center">
          <div className="text-sm text-foreground/70">
            No MVP, estamos focados no almoço. Suporte a jantar virá em breve.
          </div>

          {/* "Segmented" simples de período — jantar desabilitado por enquanto */}
          <div className="inline-flex items-center rounded-md border p-1">
            <span className="rounded-sm bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white">
              Almoço
            </span>
            <span
              title="Em breve"
              aria-disabled
              className="cursor-not-allowed px-3 py-1.5 text-xs text-foreground/50"
            >
              Jantar (em breve)
            </span>
          </div>
        </div>
      </section>

      {/* Conteúdo das páginas filhas */}
      <Outlet />
    </div>
  );
}
