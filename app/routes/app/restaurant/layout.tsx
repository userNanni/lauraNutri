import { Outlet, Link, useLocation } from "react-router";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  ChefHat,
  BookOpenText,
  CalendarCheck,
  ClipboardList,
  Leaf,
} from "lucide-react";

/**
 * Layout da área do Restaurante.
 * - Header com branding + CTAs para Cardápio, Disponibilidade e Planejamentos.
 * - Banner informativo sobre foco no almoço no MVP e restaurante padrão via .env.
 * - Outlet para renderizar as páginas filhas.
 */
export default function RestaurantsLayout() {
  const { pathname } = useLocation();

  const isMenu = pathname.startsWith("/app/restaurants/menu");
  const isAvail = pathname.startsWith("/app/restaurants/availability");
  const isPlans = pathname.startsWith("/app/restaurants/plans");

  return (
    <div className="space-y-6">
      {/* Header / Ações rápidas */}
      <section className="rounded-xl border bg-card p-4 text-card-foreground shadow-sm md:p-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs text-foreground/80">
              <ChefHat className="h-4 w-4 text-orange-500" />
              LauraNutri • Restaurante
            </div>
            <h1 className="text-xl font-semibold tracking-tight md:text-2xl">
              Central do restaurante
            </h1>
            <p className="mt-1 text-sm text-foreground/70">
              Gerencie o cardápio, defina disponibilidade por dia e acompanhe
              planejamientos de clientes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link to="/app/restaurants/menu">
              <Button
                variant={isMenu ? "default" : "outline"}
                className={
                  isMenu
                    ? "bg-gradient-to-tr from-orange-500 to-emerald-600 text-white hover:opacity-95"
                    : "border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
                }
              >
                <BookOpenText className="mr-2 h-4 w-4" />
                Cardápio
              </Button>
            </Link>

            <Link to="/app/restaurants/availability">
              <Button
                variant={isAvail ? "default" : "outline"}
                className={
                  isAvail
                    ? "bg-gradient-to-tr from-orange-500 to-emerald-600 text-white hover:opacity-95"
                    : "border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
                }
              >
                <CalendarCheck className="mr-2 h-4 w-4" />
                Disponibilidade
              </Button>
            </Link>

            <Link to="/app/restaurants/plans">
              <Button
                variant={isPlans ? "default" : "outline"}
                className={
                  isPlans
                    ? "bg-gradient-to-tr from-orange-500 to-emerald-600 text-white hover:opacity-95"
                    : "border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
                }
              >
                <ClipboardList className="mr-2 h-4 w-4" />
                Planejamentos
              </Button>
            </Link>
          </div>
        </div>

        <Separator className="my-4" />

        {/* Banner informativo */}
        <div className="flex flex-col items-start justify-between gap-3 md:flex-row md:items-center">
          <div className="text-sm text-foreground/70">
            No MVP, o foco é o almoço. Garanta que o cardápio do almoço esteja
            atualizado e com disponibilidade por data.
          </div>

          <div className="inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs">
            <Leaf className="h-4 w-4 text-emerald-600" />
            Usando restaurante padrão via VITE_DEFAULT_RESTAURANT_ID
          </div>
        </div>
      </section>

      {/* Conteúdo das páginas filhas */}
      <Outlet />
    </div>
  );
}
