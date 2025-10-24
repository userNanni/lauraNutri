import * as React from "react";
import { Link } from "react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import supabase from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CalendarClock,
  Plus,
  RefreshCw,
  UtensilsCrossed,
  ArrowRight,
} from "lucide-react";

/**
 * Planner de 14 dias (almoço por padrão, jantar em breve)
 * - Mostra 14 cards a partir de hoje
 * - Se não houver plano para o range, oferece criar o plano e os dias
 * - Cada card mostra resumo simples: data e kcal planejadas (total do dia)
 * - Clica no card para ir ao detalhe do dia (/app/user/plan/:date)
 *
 * Requisitos:
 * - Variáveis de ambiente:
 *   VITE_DEFAULT_RESTAURANT_ID (UUID do restaurante no Supabase)
 */

const PERIOD: "lunch" | "dinner" = "lunch"; // MVP foco em almoço
const DAYS = 14;

const RESTAURANT_ID = import.meta.env.VITE_DEFAULT_RESTAURANT_ID as
  | string
  | undefined;

type MealPlan = {
  id: string;
  user_id: string;
  restaurant_id: string;
  start_date: string; // YYYY-MM-DD
  end_date: string; // YYYY-MM-DD
};

type MealPlanDay = {
  id: string;
  meal_plan_id: string;
  date: string; // YYYY-MM-DD
  period: "lunch" | "dinner";
  total_calories: number | null;
};

export default function UserPlanPage() {
  const qc = useQueryClient();

  const today = startOfDay(new Date());
  const startDate = toYMD(today);
  const endDate = toYMD(addDays(today, DAYS - 1));
  const allDates = React.useMemo(
    () => rangeDays(today, DAYS).map(toYMD),
    [today]
  );

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ["plan", "range", startDate, endDate, PERIOD],
    queryFn: async () => {
      // 1) Sessão
      const {
        data: { session },
        error: sessErr,
      } = await supabase.auth.getSession();
      if (sessErr) throw sessErr;
      const userId = session?.user?.id;
      if (!userId)
        throw new Error("Sessão não encontrada. Faça login novamente.");

      // 2) Buscar plano que cubra este range
      // Regra: start_date <= startDate AND end_date >= endDate
      const { data: plans, error: pErr } = await supabase
        .from("meal_plans")
        .select("*")
        .lte("start_date", startDate)
        .gte("end_date", endDate)
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(1);

      if (pErr) throw pErr;

      const plan = (plans?.[0] ?? null) as MealPlan | null;

      // 3) Se houver plano, buscar os dias
      let days: MealPlanDay[] = [];
      if (plan) {
        const { data: d, error: dErr } = await supabase
          .from("meal_plan_days")
          .select("id, meal_plan_id, date, period, total_calories")
          .eq("meal_plan_id", plan.id)
          .eq("period", PERIOD)
          .in("date", allDates);

        if (dErr) throw dErr;
        days = (d ?? []) as MealPlanDay[];
      }

      return { userId, plan, days };
    },
  });

  const creating = useMutation({
    mutationKey: ["plan", "create", startDate, endDate, PERIOD],
    mutationFn: async () => {
      if (!RESTAURANT_ID) {
        throw new Error(
          "VITE_DEFAULT_RESTAURANT_ID não configurado. Defina o restaurante padrão no seu .env."
        );
      }

      // 1) Sessão
      const {
        data: { session },
        error: sessErr,
      } = await supabase.auth.getSession();
      if (sessErr) throw sessErr;
      const userId = session?.user?.id;
      if (!userId)
        throw new Error("Sessão não encontrada. Faça login novamente.");

      // 2) Criar plano cobrindo o range
      const planInsert = {
        user_id: userId,
        restaurant_id: RESTAURANT_ID,
        start_date: startDate,
        end_date: endDate,
      };

      const { data: newPlans, error: insErr } = await supabase
        .from("meal_plans")
        .insert(planInsert)
        .select("*")
        .single();

      if (insErr) throw insErr;

      const planId = (newPlans as MealPlan).id;

      // 3) Criar dias do plano (apenas almoço por enquanto)
      const dayRows = allDates.map((d) => ({
        meal_plan_id: planId,
        date: d,
        period: PERIOD,
        total_calories: 0,
        status: "draft", // se sua tabela tiver esse campo
      }));

      const { error: dayErr } = await supabase
        .from("meal_plan_days")
        .insert(dayRows);

      if (dayErr) throw dayErr;

      return planId;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({
        queryKey: ["plan", "range", startDate, endDate, PERIOD],
      });
    },
  });

  const hasPlan = !!data?.plan;

  return (
    <div className="space-y-6">
      {/* Header do planner */}
      <section className="rounded-xl border bg-card p-4 text-card-foreground shadow-sm md:p-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs text-foreground/80">
              <CalendarClock className="h-4 w-4 text-emerald-600" />
              Planner de 14 dias • Almoço
            </div>
            <h2 className="text-xl font-semibold tracking-tight md:text-2xl">
              {formatHuman(startDate)} — {formatHuman(endDate)}
            </h2>
            <p className="mt-1 text-sm text-foreground/70">
              Clique em um dia para escolher os itens e quantidades. As calorias
              serão calculadas automaticamente.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={() => refetch()}
              disabled={isRefetching || isLoading}
              className="border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Atualizar
            </Button>

            {!hasPlan && (
              <Button
                onClick={() => creating.mutate()}
                disabled={creating.isPending}
                className="bg-gradient-to-tr from-orange-500 to-emerald-600 text-white hover:opacity-95"
              >
                {creating.isPending ? (
                  "Criando plano..."
                ) : (
                  <>
                    <Plus className="mr-2 h-4 w-4" />
                    Criar plano de 14 dias
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Estados de carregamento/erro */}
      {isLoading && (
        <Grid>
          {Array.from({ length: DAYS }).map((_, i) => (
            <Card key={i} className="border-muted-foreground/10 shadow-sm">
              <CardContent className="p-4">
                <Skeleton className="mb-3 h-1.5 w-16" />
                <Skeleton className="mb-1 h-4 w-24" />
                <Skeleton className="h-3 w-20" />
                <div className="mt-4">
                  <Skeleton className="h-8 w-28" />
                </div>
              </CardContent>
            </Card>
          ))}
        </Grid>
      )}

      {isError && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700">
          {(error as any)?.message || "Falha ao carregar o planner."}
        </div>
      )}

      {/* Grid de dias */}
      {!isLoading && !isError && (
        <>
          {!hasPlan ? (
            <EmptyState />
          ) : (
            <Grid>
              {allDates.map((d) => {
                const day = data?.days?.find((x) => x.date === d);
                const kcal = day?.total_calories ?? 0;
                return <DayCard key={d} date={d} kcal={kcal} hasDay={!!day} />;
              })}
            </Grid>
          )}
        </>
      )}
    </div>
  );
}

/* -------------------- UI Components -------------------- */

function Grid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {children}
    </div>
  );
}

function DayCard({
  date,
  kcal,
  hasDay,
}: {
  date: string; // YYYY-MM-DD
  kcal: number;
  hasDay: boolean;
}) {
  const accent = "bg-gradient-to-tr from-emerald-500 to-orange-500";

  return (
    <Card className="border-muted-foreground/10 shadow-sm">
      <CardContent className="p-4">
        <div className={`mb-3 h-1.5 w-16 rounded-full ${accent}`} />
        <div className="mb-1 text-xs text-foreground/60">
          {weekdayLabel(date)}
        </div>
        <div className="text-sm font-medium">{formatHuman(date)}</div>
        <div className="mt-2 text-sm text-foreground/70">{kcal} kcal</div>

        <div className="mt-4">
          <Link to={`/app/user/plan/${date}`}>
            <Button
              size="sm"
              variant={hasDay ? "outline" : "default"}
              className={
                hasDay
                  ? "border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
                  : "bg-gradient-to-tr from-orange-500 to-emerald-600 text-white hover:opacity-95"
              }
            >
              {hasDay ? "Editar dia" : "Planejar dia"}
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border bg-card p-8 text-center text-card-foreground shadow-sm">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-tr from-orange-500 to-emerald-600 text-white">
        <UtensilsCrossed className="h-6 w-6" />
      </div>
      <h3 className="text-lg font-semibold">
        Você ainda não tem um plano para este período
      </h3>
      <p className="mt-2 max-w-md text-sm text-foreground/70">
        Crie um plano de 14 dias começando hoje. Você poderá escolher os pratos
        de cada dia e ver as calorias automaticamente.
      </p>
      <p className="mt-1 text-xs text-foreground/50">
        Obs.: usamos o restaurante padrão definido no seu ambiente.
      </p>
      <div className="mt-4">
        <Button
          onClick={() =>
            // Dispara pelo botão de "Criar plano" do header via click programático
            document
              .querySelector<HTMLButtonElement>("[data-create-plan]")
              ?.click()
          }
          className="bg-gradient-to-tr from-orange-500 to-emerald-600 text-white hover:opacity-95"
        >
          <Plus className="mr-2 h-4 w-4" />
          Criar plano de 14 dias
        </Button>
      </div>
    </div>
  );
}

/* -------------------- Date helpers -------------------- */

function toYMD(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function addDays(d: Date, days: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + days);
  return startOfDay(x);
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function rangeDays(start: Date, count: number): Date[] {
  return Array.from({ length: count }, (_, i) => addDays(start, i));
}

function formatHuman(ymd: string): string {
  const d = new Date(ymd + "T00:00:00");
  return d.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
  });
}

function weekdayLabel(ymd: string): string {
  const d = new Date(ymd + "T00:00:00");
  return d.toLocaleDateString("pt-BR", {
    weekday: "short",
  });
}
