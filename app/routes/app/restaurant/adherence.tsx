import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import supabase from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BadgePercent,
  RefreshCw,
  TrendingUp,
  Users2,
  CalendarRange,
  Info,
} from "lucide-react";

const RESTAURANT_ID = import.meta.env.VITE_DEFAULT_RESTAURANT_ID as
  | string
  | undefined;

type Period = "lunch" | "dinner";

type PlannedRow = {
  date: string;
  period: Period;
  total_calories: number | null;
  meal_plans: { user_id: string; restaurant_id: string };
};

type IntakeItemRow = {
  calories_total: number | null;
  food_intakes: {
    user_id: string;
    occurred_at: string;
    status: "draft" | "confirmed";
  };
  menu_items: { restaurant_id: string };
};

export default function RestaurantsAdherence() {
  const today = startOfDay(new Date());
  const defaultEnd = toYMD(today);
  const defaultStart = toYMD(addDays(today, -13)); // últimos 14 dias

  const [startDate, setStartDate] = React.useState(defaultStart);
  const [endDate, setEndDate] = React.useState(defaultEnd);
  const period: Period = "lunch"; // foco do MVP

  const q = useQuery({
    queryKey: [
      "restaurants-adherence",
      RESTAURANT_ID,
      startDate,
      endDate,
      period,
    ],
    enabled: !!RESTAURANT_ID,
    queryFn: async () => {
      if (!RESTAURANT_ID) {
        throw new Error("VITE_DEFAULT_RESTAURANT_ID não configurado.");
      }

      // 1) Planejado por dia e por usuário (apenas almoço) via join com meal_plans
      const { data: plannedRows, error: planErr } = await supabase
        .from("meal_plan_days")
        .select(
          "date, period, total_calories, meal_plans!inner(user_id,restaurant_id)"
        )
        .eq("period", "lunch")
        .eq("meal_plans.restaurant_id", RESTAURANT_ID)
        .gte("date", startDate)
        .lte("date", endDate);

      if (planErr) throw planErr;

      // 2) Realizado por item (somamos por data/usuário) limitando ao cardápio deste restaurante
      const { data: intakeItemRows, error: intakeErr } = await supabase
        .from("food_intake_items")
        .select(
          "calories_total, food_intakes!inner(user_id,occurred_at,status), menu_items!inner(restaurant_id)"
        )
        .eq("menu_items.restaurant_id", RESTAURANT_ID)
        .eq("food_intakes.status", "confirmed")
        .gte("food_intakes.occurred_at", startDate + "T00:00:00")
        .lte("food_intakes.occurred_at", endDate + "T23:59:59.999999");

      if (intakeErr) throw intakeErr;

      // 3) Eixos de datas
      const allDays = rangeDays(
        ymdToDate(startDate),
        diffDays(startDate, endDate) + 1
      ).map(toYMD);

      // Maps agregados
      const plannedByDate = new Map<string, number>();
      const actualByDate = new Map<string, number>();
      const plannedByUser = new Map<string, number>();
      const actualByUser = new Map<string, number>();

      for (const d of allDays) {
        plannedByDate.set(d, 0);
        actualByDate.set(d, 0);
      }

      for (const r of (plannedRows ?? []) as any as PlannedRow[]) {
        const d = r.date;
        const kcal = Number(r.total_calories ?? 0);
        plannedByDate.set(d, (plannedByDate.get(d) ?? 0) + kcal);
        plannedByUser.set(
          r.meal_plans.user_id,
          (plannedByUser.get(r.meal_plans.user_id) ?? 0) + kcal
        );
      }

      for (const r of (intakeItemRows ?? []) as any as IntakeItemRow[]) {
        if (r.food_intakes.status !== "confirmed") continue;
        const d = toYMD(new Date(r.food_intakes.occurred_at));
        const kcal = Number(r.calories_total ?? 0);
        // por dia
        if (d >= startDate && d <= endDate) {
          actualByDate.set(d, (actualByDate.get(d) ?? 0) + kcal);
        }
        // por usuário
        const uid = r.food_intakes.user_id;
        actualByUser.set(uid, (actualByUser.get(uid) ?? 0) + kcal);
      }

      const series = allDays.map((d) => ({
        date: d,
        planned: round2(plannedByDate.get(d) ?? 0),
        actual: round2(actualByDate.get(d) ?? 0),
      }));

      const sumPlanned = round2(series.reduce((a, p) => a + p.planned, 0));
      const sumActual = round2(series.reduce((a, p) => a + p.actual, 0));
      const adherence =
        sumPlanned > 0 ? round2((sumActual / sumPlanned) * 100) : null;

      // Por usuário (top 10 por planejado)
      const userIds = new Set<string>([
        ...Array.from(plannedByUser.keys()),
        ...Array.from(actualByUser.keys()),
      ]);
      const users: {
        user_id: string;
        planned: number;
        actual: number;
        adherence: number | null;
      }[] = [];
      for (const uid of userIds) {
        const p = round2(plannedByUser.get(uid) ?? 0);
        const a = round2(actualByUser.get(uid) ?? 0);
        users.push({
          user_id: uid,
          planned: p,
          actual: a,
          adherence: p > 0 ? round2((a / p) * 100) : null,
        });
      }
      users.sort((u1, u2) => (u2.planned || 0) - (u1.planned || 0));
      const usersTop = users.slice(0, 10);

      return {
        series,
        sumPlanned,
        sumActual,
        adherence,
        usersTop,
        daysCount: allDays.length,
      };
    },
  });

  const onQuick = (days: number) => {
    const end = toYMD(today);
    const start = toYMD(addDays(today, 1 - days));
    setStartDate(start);
    setEndDate(end);
  };

  return (
    <div className="space-y-6">
      {/* Header / filtros */}
      <section className="rounded-xl border bg-card p-4 text-card-foreground shadow-sm md:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs text-foreground/80">
              <BadgePercent className="h-4 w-4 text-orange-500" />
              Adesão • Almoço
            </div>
            <h1 className="text-xl font-semibold tracking-tight md:text-2xl">
              Planejado x Realizado por clientes
            </h1>
            <p className="mt-1 text-sm text-foreground/70">
              Analise a adesão dos clientes ao plano no período selecionado,
              considerando o cardápio deste restaurante.
            </p>
          </div>

          <div className="grid w-full max-w-xl grid-cols-1 items-end gap-2 sm:grid-cols-3">
            <div>
              <label
                htmlFor="start"
                className="mb-1 block text-xs text-foreground/70"
              >
                Início
              </label>
              <Input
                id="start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <label
                htmlFor="end"
                className="mb-1 block text-xs text-foreground/70"
              >
                Fim
              </label>
              <Input
                id="end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => q.refetch()}
                disabled={q.isFetching}
                className="mt-6 w-full border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Atualizar
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => onQuick(7)}>
            7 dias
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onQuick(14)}>
            14 dias
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onQuick(30)}>
            30 dias
          </Button>
        </div>

        {!RESTAURANT_ID && (
          <div className="mt-4 flex items-start gap-2 rounded-md border border-yellow-500/30 bg-yellow-500/10 p-3 text-sm text-yellow-800">
            <Info className="mt-0.5 h-4 w-4" />
            Defina VITE_DEFAULT_RESTAURANT_ID no .env para ver os dados de
            adesão.
          </div>
        )}
      </section>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Calorias planejadas"
          value={q.data ? fmtKcal(q.data.sumPlanned) : ""}
          icon={<CalendarRange className="h-4 w-4 text-emerald-600" />}
          loading={q.isLoading}
        />
        <KpiCard
          title="Calorias ingeridas"
          value={q.data ? fmtKcal(q.data.sumActual) : ""}
          icon={<TrendingUp className="h-4 w-4 text-orange-500" />}
          loading={q.isLoading}
        />
        <KpiCard
          title="Adesão geral"
          value={q.data?.adherence != null ? `${q.data.adherence}%` : "—"}
          icon={<BadgePercent className="h-4 w-4 text-emerald-600" />}
          loading={q.isLoading}
        />
        <KpiCard
          title="Dias analisados"
          value={q.data ? String(q.data.daysCount) : ""}
          icon={<Users2 className="h-4 w-4 text-emerald-600" />}
          loading={q.isLoading}
        />
      </div>

      {/* Gráfico */}
      <Card className="border-muted-foreground/10 shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Evolução diária (kcal)</CardTitle>
        </CardHeader>
        <CardContent>
          {q.isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-8 w-40" />
              <Skeleton className="h-40 w-full" />
            </div>
          ) : q.isError ? (
            <div className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-700">
              {(q.error as any)?.message ?? "Falha ao carregar série."}
            </div>
          ) : q.data && q.data.series.length > 0 ? (
            <>
              <MiniLineChart
                points={q.data.series}
                plannedColor="#059669" // emerald-600
                actualColor="#F97316" // orange-500
              />
              <div className="mt-3 flex items-center gap-4 text-xs text-foreground/60">
                <LegendDot color="#059669" label="Planejado" />
                <LegendDot color="#F97316" label="Ingerido" />
              </div>
            </>
          ) : (
            <div className="text-sm text-foreground/70">
              Sem dados para o período.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tabela por dia */}
      <Card className="border-muted-foreground/10 shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Detalhe por dia</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Separator />
          {q.isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full" />
              ))}
            </div>
          ) : q.data && q.data.series.length > 0 ? (
            <div className="divide-y">
              <div className="grid grid-cols-4 gap-2 px-4 py-3 text-xs font-medium text-foreground/60">
                <div>Data</div>
                <div className="text-right">Planejado</div>
                <div className="text-right">Ingerido</div>
                <div className="text-right">Adesão</div>
              </div>
              {q.data.series.map((p) => {
                const pct =
                  p.planned > 0 ? round2((p.actual / p.planned) * 100) : null;
                return (
                  <div
                    key={p.date}
                    className="grid grid-cols-4 items-center gap-2 px-4 py-2 text-sm"
                  >
                    <div className="truncate">{formatHuman(p.date)}</div>
                    <div className="text-right">{fmtKcal(p.planned)}</div>
                    <div className="text-right">{fmtKcal(p.actual)}</div>
                    <div className="text-right">
                      {pct != null ? `${pct}%` : "—"}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-4 text-sm text-foreground/70">Sem dados.</div>
          )}
        </CardContent>
      </Card>

      {/* Tabela por usuário */}
      <Card className="border-muted-foreground/10 shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            Adesão por usuário (Top 10 planejado)
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Separator />
          {q.isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full" />
              ))}
            </div>
          ) : q.data && q.data.usersTop.length > 0 ? (
            <div className="divide-y">
              <div className="grid grid-cols-4 gap-2 px-4 py-3 text-xs font-medium text-foreground/60">
                <div>Usuário</div>
                <div className="text-right">Planejado</div>
                <div className="text-right">Ingerido</div>
                <div className="text-right">Adesão</div>
              </div>
              {q.data.usersTop.map((u) => (
                <div
                  key={u.user_id}
                  className="grid grid-cols-4 items-center gap-2 px-4 py-2 text-sm"
                >
                  <div className="truncate">{u.user_id.slice(0, 12)}…</div>
                  <div className="text-right">{fmtKcal(u.planned)}</div>
                  <div className="text-right">{fmtKcal(u.actual)}</div>
                  <div className="text-right">
                    {u.adherence != null ? `${u.adherence}%` : "—"}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 text-sm text-foreground/70">Sem dados.</div>
          )}
        </CardContent>
      </Card>

      {/* Hint */}
      <div className="flex items-start gap-3 rounded-md border bg-muted/40 p-3 text-sm text-foreground/80">
        <Info className="mt-0.5 h-4 w-4 text-emerald-600" />
        <div>
          Para “Ingerido”, somamos as calorias dos itens de ingestões
          confirmadas que usam pratos deste restaurante. “Planejado” considera
          apenas almoço. Se você usa múltiplos restaurantes, alterne o valor de
          VITE_DEFAULT_RESTAURANT_ID.
        </div>
      </div>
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
            {loading ? <Skeleton className="h-6 w-20" /> : value}
          </div>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-md bg-muted/60">
          {icon}
        </div>
      </CardContent>
    </Card>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span
        className="inline-block h-2.5 w-2.5 rounded-full"
        style={{ backgroundColor: color }}
      />
      <span className="text-xs">{label}</span>
    </div>
  );
}

/**
 * Gráfico de linhas minimalista (SVG)
 */
function MiniLineChart({
  points,
  plannedColor = "#059669",
  actualColor = "#F97316",
}: {
  points: { date: string; planned: number; actual: number }[];
  plannedColor?: string;
  actualColor?: string;
}) {
  const padding = { top: 8, right: 8, bottom: 20, left: 32 };
  const width = Math.max(points.length * 28, 320);
  const height = 180;

  const maxY = Math.max(
    1,
    ...points.map((p) => p.planned),
    ...points.map((p) => p.actual)
  );

  const x = (i: number) =>
    padding.left +
    (i * (width - padding.left - padding.right)) /
      Math.max(1, points.length - 1);
  const y = (v: number) =>
    padding.top + (height - padding.top - padding.bottom) * (1 - v / maxY);

  const path = (key: "planned" | "actual", color: string) => {
    const d = points
      .map(
        (p, i) =>
          `${i === 0 ? "M" : "L"} ${x(i).toFixed(2)} ${y(p[key]).toFixed(2)}`
      )
      .join(" ");
    return <path d={d} fill="none" stroke={color} strokeWidth={2} />;
  };

  const yTicks = calcNiceTicks(5, maxY);

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-64 w-full min-w-[320px]"
      >
        {/* Grades Y */}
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

        {/* Linhas */}
        {path("planned", plannedColor)}
        {path("actual", actualColor)}

        {/* Pontos */}
        {points.map((p, i) => (
          <circle
            key={`p-${i}`}
            cx={x(i)}
            cy={y(p.planned)}
            r={2.5}
            fill={plannedColor}
          />
        ))}
        {points.map((p, i) => (
          <circle
            key={`a-${i}`}
            cx={x(i)}
            cy={y(p.actual)}
            r={2.5}
            fill={actualColor}
          />
        ))}

        {/* Labels X (esparsos) */}
        {points.map((p, i) =>
          i % Math.ceil(points.length / 6) === 0 ? (
            <text
              key={`x-${i}`}
              x={x(i)}
              y={height - 4}
              fontSize={10}
              textAnchor="middle"
              fill="currentColor"
              opacity={0.6}
            >
              {formatShort(p.date)}
            </text>
          ) : null
        )}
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
function ymdToDate(ymd: string) {
  return new Date(ymd + "T00:00:00");
}
function diffDays(aYmd: string, bYmd: string) {
  const a = ymdToDate(aYmd).getTime();
  const b = ymdToDate(bYmd).getTime();
  return Math.max(0, Math.round((b - a) / (24 * 3600 * 1000)));
}
function rangeDays(start: Date, count: number): Date[] {
  return Array.from({ length: count }, (_, i) => addDays(start, i));
}
function formatHuman(ymd: string) {
  const d = new Date(ymd + "T00:00:00");
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}
function formatShort(ymd: string) {
  const d = new Date(ymd + "T00:00:00");
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}
function round2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
function fmtKcal(n: number) {
  return `${round2(n)} kcal`;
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
