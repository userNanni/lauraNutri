import * as React from "react";
import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import supabase from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Gauge,
  BookOpenText,
  Users2,
  CalendarRange,
  ClipboardList,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";

const RESTAURANT_ID = import.meta.env.VITE_DEFAULT_RESTAURANT_ID as
  | string
  | undefined;

type MealPlan = {
  id: string;
  user_id: string;
  restaurant_id: string;
  start_date: string;
  end_date: string;
  created_at: string;
};

type DayRow = {
  date: string; // YYYY-MM-DD
  period: "lunch" | "dinner";
};

export default function RestaurantsDashboard() {
  const today = startOfDay(new Date());
  const startDate = toYMD(today);
  const endDate = toYMD(addDays(today, 13));
  const allDates = React.useMemo(
    () => rangeDays(today, 14).map(toYMD),
    [today]
  );

  const q = useQuery({
    queryKey: ["restaurants-dashboard", RESTAURANT_ID, startDate, endDate],
    enabled: !!RESTAURANT_ID,
    queryFn: async () => {
      if (!RESTAURANT_ID)
        throw new Error("VITE_DEFAULT_RESTAURANT_ID não configurado.");

      // Menu items ativos (count)
      const menuRes = await supabase
        .from("menu_items")
        .select("id", { count: "exact", head: true })
        .eq("restaurant_id", RESTAURANT_ID)
        .eq("is_active", true);
      if (menuRes.error) throw menuRes.error;
      const activeMenuItems = menuRes.count ?? 0;

      // Planos que cobrem qualquer dia do range [startDate, endDate]
      // Critério de interseção: plan.start_date <= endDate && plan.end_date >= startDate
      const { data: plans, error: plansErr } = await supabase
        .from("meal_plans")
        .select("id,user_id,restaurant_id,start_date,end_date,created_at")
        .eq("restaurant_id", RESTAURANT_ID)
        .lte("start_date", endDate)
        .gte("end_date", startDate)
        .order("created_at", { ascending: false });
      if (plansErr) throw plansErr;

      const uniqueUsers = new Set((plans ?? []).map((p) => p.user_id)).size;
      const recentPlans = (plans ?? []).slice(0, 5) as MealPlan[];

      // Dias planejados (apenas almoço) no range, via join
      const { data: days, error: daysErr } = await supabase
        .from("meal_plan_days")
        .select("date, period, meal_plans!inner(restaurant_id)")
        .eq("period", "lunch")
        .eq("meal_plans.restaurant_id", RESTAURANT_ID)
        .gte("date", startDate)
        .lte("date", endDate);
      if (daysErr) throw daysErr;

      // Série: quantidade de almoços planejados por dia
      const lunchesByDate = new Map<string, number>();
      for (const d of allDates) lunchesByDate.set(d, 0);
      for (const row of (days ?? []) as any as DayRow[]) {
        lunchesByDate.set(row.date, (lunchesByDate.get(row.date) ?? 0) + 1);
      }
      const series = allDates.map((d) => ({
        date: d,
        plannedLunches: lunchesByDate.get(d) ?? 0,
      }));

      return {
        activeMenuItems,
        uniqueUsers,
        recentPlans,
        series,
        periodDays: allDates.length,
      };
    },
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-xl border bg-card p-4 text-card-foreground shadow-sm md:p-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs text-foreground/80">
              <Gauge className="h-4 w-4 text-orange-500" />
              Painel do Restaurante
            </div>
            <h1 className="text-xl font-semibold tracking-tight md:text-2xl">
              Visão geral (próximos 14 dias)
            </h1>
            <p className="mt-1 text-sm text-foreground/70">
              Acompanhe itens do cardápio, clientes com planos ativos e volume
              de almoços planejados.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link to="/app/restaurants/menu">
              <Button
                variant="outline"
                className="border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
              >
                <BookOpenText className="mr-2 h-4 w-4" />
                Cardápio
              </Button>
            </Link>
            <Link to="/app/restaurants/availability">
              <Button
                variant="outline"
                className="border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
              >
                <CalendarRange className="mr-2 h-4 w-4" />
                Disponibilidade
              </Button>
            </Link>
            <Link to="/app/restaurants/plans">
              <Button className="bg-gradient-to-tr from-orange-500 to-emerald-600 text-white hover:opacity-95">
                <ClipboardList className="mr-2 h-4 w-4" />
                Planejamentos
              </Button>
            </Link>
            <Button
              variant="ghost"
              onClick={() => q.refetch()}
              disabled={q.isFetching}
              className="gap-2"
              title="Atualizar"
            >
              <RefreshCw className="h-4 w-4" />
              Atualizar
            </Button>
          </div>
        </div>

        {!RESTAURANT_ID && (
          <div className="mt-4 flex items-start gap-2 rounded-md border border-yellow-500/30 bg-yellow-500/10 p-3 text-sm text-yellow-800">
            <AlertTriangle className="mt-0.5 h-4 w-4" />
            Defina VITE_DEFAULT_RESTAURANT_ID no .env para ver os dados deste
            painel.
          </div>
        )}
      </section>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <KpiCard
          title="Itens ativos no cardápio"
          value={q.data ? String(q.data.activeMenuItems) : ""}
          icon={<BookOpenText className="h-4 w-4 text-emerald-600" />}
          loading={q.isLoading}
        />
        <KpiCard
          title="Clientes com planos no período"
          value={q.data ? String(q.data.uniqueUsers) : ""}
          icon={<Users2 className="h-4 w-4 text-orange-500" />}
          loading={q.isLoading}
        />
        <KpiCard
          title="Dias no horizonte"
          value="14"
          icon={<CalendarRange className="h-4 w-4 text-emerald-600" />}
          loading={false}
        />
      </div>

      {/* Série: almoços planejados por dia */}
      <Card className="border-muted-foreground/10 shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            Almoços planejados por dia
          </CardTitle>
        </CardHeader>
        <CardContent>
          {q.isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-6 w-44" />
              <Skeleton className="h-48 w-full" />
            </div>
          ) : q.isError ? (
            <div className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-700">
              {(q.error as any)?.message ?? "Falha ao carregar série."}
            </div>
          ) : q.data && q.data.series.length > 0 ? (
            <>
              <MiniBarChart
                points={q.data.series}
                color="#059669" // emerald-600
              />
              <div className="mt-2 text-xs text-foreground/60">
                Janela: {formatHuman(startDate)} — {formatHuman(endDate)}
              </div>
            </>
          ) : (
            <div className="text-sm text-foreground/70">
              Sem dados para o período.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Planos recentes */}
      <Card className="border-muted-foreground/10 shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            Planos criados recentemente
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Separator />
          {q.isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full" />
              ))}
            </div>
          ) : q.data && q.data.recentPlans.length > 0 ? (
            <div className="divide-y">
              <div className="grid grid-cols-4 gap-2 px-4 py-3 text-xs font-medium text-foreground/60">
                <div>Plano</div>
                <div>Usuário</div>
                <div className="text-right">Início</div>
                <div className="text-right">Fim</div>
              </div>
              {q.data.recentPlans.map((p) => (
                <div
                  key={p.id}
                  className="grid grid-cols-4 items-center gap-2 px-4 py-2 text-sm"
                >
                  <div className="truncate">{p.id.slice(0, 8)}</div>
                  <div className="truncate">{p.user_id.slice(0, 10)}…</div>
                  <div className="text-right">{formatHuman(p.start_date)}</div>
                  <div className="text-right">{formatHuman(p.end_date)}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 text-sm text-foreground/70">
              Nenhum plano recente.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

/* -------------------- UI components -------------------- */

function KpiCard({
  title,
  value,
  icon,
  loading,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  loading?: boolean;
}) {
  return (
    <Card className="border-muted-foreground/10 shadow-sm">
      <CardContent className="flex items-center justify-between p-4">
        <div>
          <div className="text-xs text-foreground/60">{title}</div>
          <div className="mt-1 text-lg font-semibold">
            {loading ? <Skeleton className="h-6 w-16" /> : value}
          </div>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-md bg-muted/60">
          {icon}
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Mini gráfico de barras (SVG puro)
 */
function MiniBarChart({
  points,
  color = "#059669",
}: {
  points: { date: string; plannedLunches: number }[];
  color?: string;
}) {
  const padding = { top: 8, right: 8, bottom: 24, left: 32 };
  const barWidth = 18;
  const gap = 10;
  const width =
    padding.left + padding.right + points.length * (barWidth + gap) - gap;
  const height = 200;
  const maxY = Math.max(1, ...points.map((p) => p.plannedLunches));

  const x = (i: number) => padding.left + i * (barWidth + gap);
  const y = (v: number) =>
    padding.top + (height - padding.top - padding.bottom) * (1 - v / maxY);
  const yTicks = calcNiceTicks(4, maxY);

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-64 w-full min-w-[360px]"
      >
        {/* grid y */}
        {yTicks.map((t, idx) => (
          <g key={idx}>
            <line
              x1={padding.left}
              x2={width - padding.right}
              y1={y(t)}
              y2={y(t)}
              stroke="currentColor"
              strokeOpacity={0.08}
              strokeWidth={1}
            />
            <text
              x={padding.left - 6}
              y={y(t)}
              fontSize={10}
              textAnchor="end"
              dominantBaseline="middle"
              fill="currentColor"
              opacity={0.6}
            >
              {Math.round(t)}
            </text>
          </g>
        ))}

        {/* bars */}
        {points.map((p, i) => (
          <g key={p.date}>
            <rect
              x={x(i)}
              y={y(p.plannedLunches)}
              width={barWidth}
              height={Math.max(
                0,
                height - padding.bottom - y(p.plannedLunches)
              )}
              fill={color}
              rx={3}
            />
            {/* x labels (sparsed) */}
            {i % Math.ceil(points.length / 6) === 0 && (
              <text
                x={x(i) + barWidth / 2}
                y={height - 6}
                fontSize={10}
                textAnchor="middle"
                fill="currentColor"
                opacity={0.6}
              >
                {formatShort(p.date)}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

/* -------------------- Utils -------------------- */

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function addDays(d: Date, days: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + days);
  x.setHours(0, 0, 0, 0);
  return x;
}
function toYMD(d: Date) {
  return d.toISOString().slice(0, 10);
}
function formatHuman(ymd: string) {
  const d = new Date(ymd + "T00:00:00");
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}
function formatShort(ymd: string) {
  const d = new Date(ymd + "T00:00:00");
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}
function rangeDays(start: Date, count: number): Date[] {
  return Array.from({ length: count }, (_, i) => addDays(start, i));
}
function calcNiceTicks(count: number, max: number) {
  if (max <= 0) return [0];
  const step = Math.max(1, niceNum(max / count));
  const ticks: number[] = [];
  for (let v = 0; v <= max + 1e-9; v += step) ticks.push(v);
  return ticks;
}
function niceNum(x: number) {
  const exp = Math.floor(Math.log10(x));
  const f = x / Math.pow(10, exp);
  const nice = f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10;
  return nice * Math.pow(10, exp);
}
