import * as React from "react";
import { useParams, useSearchParams, Link } from "react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import supabase from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft,
  CalendarClock,
  Search,
  Plus,
  Trash2,
  Pencil,
  Utensils,
  Info,
} from "lucide-react";

const RESTAURANT_ID = import.meta.env.VITE_DEFAULT_RESTAURANT_ID as
  | string
  | undefined;

type Period = "lunch" | "dinner";
type MenuItem = {
  id: string;
  name: string;
  calories_per_100g: number;
  photo_url: string | null;
  is_active: boolean;
};
type MealPlan = {
  id: string;
  user_id: string;
  restaurant_id: string;
  start_date: string;
  end_date: string;
};
type DayMeta = {
  planId: string | null;
  dayId: string | null;
  total_calories: number;
};
type PlanItem = {
  id: string;
  menu_item_id: string;
  quantity_g: number;
  calories_total: number;
};

export default function DayDetailPage() {
  const qc = useQueryClient();
  const { date: dateParam } = useParams();
  const [sp] = useSearchParams();
  const period = (sp.get("period") as Period) || "lunch";

  const [search, setSearch] = React.useState("");
  const [addOpen, setAddOpen] = React.useState(false);
  const [editOpen, setEditOpen] = React.useState<null | string>(null); // itemId being edited
  const [selectedToAdd, setSelectedToAdd] = React.useState<string | null>(null);
  const [gramsToAdd, setGramsToAdd] = React.useState<number>(100);
  const [gramsToEdit, setGramsToEdit] = React.useState<number>(0);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const date = dateParam && isValidYMD(dateParam) ? dateParam : null;

  // MENU
  const menuQuery = useQuery({
    queryKey: ["menu", RESTAURANT_ID],
    enabled: !!RESTAURANT_ID,
    queryFn: async (): Promise<MenuItem[]> => {
      if (!RESTAURANT_ID)
        throw new Error("VITE_DEFAULT_RESTAURANT_ID não configurado.");
      const { data, error } = await supabase
        .from("menu_items")
        .select("id,name,calories_per_100g,photo_url,is_active")
        .eq("restaurant_id", RESTAURANT_ID)
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return (data ?? []) as MenuItem[];
    },
  });

  // DAY META (plan/day IDs)
  const metaQuery = useQuery({
    queryKey: ["day", "meta", date, period, RESTAURANT_ID],
    enabled: !!date && !!RESTAURANT_ID,
    queryFn: async (): Promise<DayMeta> => {
      // session
      const {
        data: { session },
        error: sErr,
      } = await supabase.auth.getSession();
      if (sErr) throw sErr;
      const userId = session?.user?.id;
      if (!userId) throw new Error("Sessão não encontrada.");

      // plan covering date
      const { data: plan, error: pErr } = await supabase
        .from("meal_plans")
        .select("id,start_date,end_date,restaurant_id")
        .eq("user_id", userId)
        .eq("restaurant_id", RESTAURANT_ID)
        .lte("start_date", date!)
        .gte("end_date", date!)
        .maybeSingle();

      if (pErr) throw pErr;

      let planId: string | null = plan?.id ?? null;

      // day for date + period
      let dayId: string | null = null;
      let total_calories = 0;

      if (planId) {
        const { data: day, error: dErr } = await supabase
          .from("meal_plan_days")
          .select("id,total_calories")
          .eq("meal_plan_id", planId)
          .eq("date", date!)
          .eq("period", period)
          .maybeSingle();
        if (dErr) throw dErr;
        dayId = day?.id ?? null;
        total_calories = Number(day?.total_calories ?? 0);
      }

      return { planId, dayId, total_calories };
    },
  });

  // ITEMS
  const itemsQuery = useQuery({
    queryKey: ["day", "items", metaQuery.data?.dayId],
    enabled: !!metaQuery.data?.dayId,
    queryFn: async (): Promise<PlanItem[]> => {
      const { data, error } = await supabase
        .from("meal_plan_items")
        .select("id,menu_item_id,quantity_g,calories_total")
        .eq("meal_plan_day_id", metaQuery.data!.dayId!);
      if (error) throw error;
      return (data ?? []) as PlanItem[];
    },
  });

  // HELPERS TO ENSURE PLAN/DAY
  const ensureDay = React.useCallback(async (ymd: string, prd: Period) => {
    if (!RESTAURANT_ID)
      throw new Error("VITE_DEFAULT_RESTAURANT_ID não configurado.");

    // session
    const {
      data: { session },
      error: sErr,
    } = await supabase.auth.getSession();
    if (sErr) throw sErr;
    const userId = session?.user?.id;
    if (!userId) throw new Error("Sessão não encontrada.");

    // find or create plan covering ymd
    const { data: foundPlan, error: findErr } = await supabase
      .from("meal_plans")
      .select("id,start_date,end_date")
      .eq("user_id", userId)
      .eq("restaurant_id", RESTAURANT_ID)
      .lte("start_date", ymd)
      .gte("end_date", ymd)
      .maybeSingle();
    if (findErr) throw findErr;

    let planId = foundPlan?.id as string | undefined;

    if (!planId) {
      // create a fresh 14-day window starting at ymd
      const start = ymd;
      const end = toYMD(addDays(new Date(ymd + "T00:00:00"), 13));
      const { data: created, error: cErr } = await supabase
        .from("meal_plans")
        .insert({
          user_id: userId,
          restaurant_id: RESTAURANT_ID,
          start_date: start,
          end_date: end,
        })
        .select("id")
        .single();
      if (cErr) throw cErr;
      planId = created.id;
    }

    // find or create day
    const { data: foundDay, error: fdErr } = await supabase
      .from("meal_plan_days")
      .select("id,total_calories")
      .eq("meal_plan_id", planId)
      .eq("date", ymd)
      .eq("period", prd)
      .maybeSingle();
    if (fdErr) throw fdErr;

    let dayId = foundDay?.id as string | undefined;

    if (!dayId) {
      const { data: createdDay, error: cdErr } = await supabase
        .from("meal_plan_days")
        .insert({
          meal_plan_id: planId,
          date: ymd,
          period: prd,
          total_calories: 0,
        })
        .select("id")
        .single();
      if (cdErr) throw cdErr;
      dayId = createdDay.id;
    }

    return { planId, dayId };
  }, []);

  // MUTATIONS
  const addItemMutation = useMutation({
    mutationFn: async (payload: { menu_item_id: string; grams: number }) => {
      setErrorMsg(null);
      if (!date) throw new Error("Data inválida.");
      const { planId, dayId } = await ensureDay(date, period);

      // fetch menu item kcal
      const mi = menuQuery.data?.find((m) => m.id === payload.menu_item_id);
      if (!mi) throw new Error("Item de cardápio não encontrado.");

      const calories_total = round2(
        (payload.grams * mi.calories_per_100g) / 100
      );

      const { error: insErr } = await supabase.from("meal_plan_items").insert({
        meal_plan_day_id: dayId,
        menu_item_id: payload.menu_item_id,
        quantity_g: payload.grams,
        calories_total,
      });
      if (insErr) throw insErr;

      await recomputeDayTotal(dayId);
    },
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({
          queryKey: ["day", "meta", date, period, RESTAURANT_ID],
        }),
        qc.invalidateQueries({ queryKey: ["day", "items"] }),
        qc.invalidateQueries({ queryKey: ["plan"] }), // atualiza grid do planner
      ]);
    },
    onError: (e: any) => setErrorMsg(e?.message ?? "Falha ao adicionar item."),
  });

  const updateItemMutation = useMutation({
    mutationFn: async (payload: { itemId: string; grams: number }) => {
      setErrorMsg(null);
      const item = itemsQuery.data?.find((i) => i.id === payload.itemId);
      if (!item) throw new Error("Item do plano não encontrado.");
      const mi = menuQuery.data?.find((m) => m.id === item.menu_item_id);
      if (!mi) throw new Error("Item de cardápio não encontrado.");

      const calories_total = round2(
        (payload.grams * mi.calories_per_100g) / 100
      );

      const { error: upErr } = await supabase
        .from("meal_plan_items")
        .update({
          quantity_g: payload.grams,
          calories_total,
        })
        .eq("id", payload.itemId);
      if (upErr) throw upErr;

      const dayId = metaQuery.data?.dayId!;
      await recomputeDayTotal(dayId);
    },
    onSuccess: async () => {
      setEditOpen(null);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["day", "items"] }),
        qc.invalidateQueries({ queryKey: ["day", "meta"] }),
        qc.invalidateQueries({ queryKey: ["plan"] }),
      ]);
    },
    onError: (e: any) => setErrorMsg(e?.message ?? "Falha ao atualizar item."),
  });

  const deleteItemMutation = useMutation({
    mutationFn: async (itemId: string) => {
      setErrorMsg(null);
      const dayId = metaQuery.data?.dayId;
      if (!dayId) throw new Error("Dia não encontrado.");
      const { error: delErr } = await supabase
        .from("meal_plan_items")
        .delete()
        .eq("id", itemId);
      if (delErr) throw delErr;
      await recomputeDayTotal(dayId);
    },
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["day", "items"] }),
        qc.invalidateQueries({ queryKey: ["day", "meta"] }),
        qc.invalidateQueries({ queryKey: ["plan"] }),
      ]);
    },
    onError: (e: any) => setErrorMsg(e?.message ?? "Falha ao remover item."),
  });

  const allItems = itemsQuery.data ?? [];
  const totalFromItems = round2(
    allItems.reduce((acc, it) => acc + Number(it.calories_total || 0), 0)
  );

  const filteredMenu =
    (menuQuery.data ?? []).filter((m) =>
      m.name.toLowerCase().includes(search.trim().toLowerCase())
    ) ?? [];

  const onClickAdd = (menuItemId: string) => {
    setSelectedToAdd(menuItemId);
    setGramsToAdd(100);
    setAddOpen(true);
  };

  const selectedEdit = editOpen
    ? allItems.find((i) => i.id === editOpen)
    : null;

  React.useEffect(() => {
    if (selectedEdit) {
      setGramsToEdit(selectedEdit.quantity_g);
    }
  }, [selectedEdit?.id]);

  if (!date) {
    return (
      <ErrorCard
        title="Data inválida"
        description="A URL deve conter uma data no formato YYYY-MM-DD."
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-xl border bg-card p-4 text-card-foreground shadow-sm md:p-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs text-foreground/80">
              <CalendarClock className="h-4 w-4 text-emerald-600" />
              {formatLong(date)} • {period === "lunch" ? "Almoço" : "Jantar"}
            </div>
            <h2 className="text-xl font-semibold tracking-tight md:text-2xl">
              Monte sua refeição do dia
            </h2>
            <p className="mt-1 text-sm text-foreground/70">
              Selecione pratos do cardápio e informe a quantidade em gramas. As
              calorias são calculadas automaticamente.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link to="/app/user/plan">
              <Button
                variant="outline"
                className="border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Voltar ao planner
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Coluna: selecionados (2 colunas) */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="border-muted-foreground/10 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Itens selecionados</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Separator />
              {itemsQuery.isLoading ? (
                <div className="space-y-2 p-4">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : allItems.length === 0 ? (
                <div className="p-6 text-sm text-foreground/70">
                  Nenhum item adicionado ainda. Use o cardápio ao lado para
                  adicionar.
                </div>
              ) : (
                <div className="divide-y">
                  {allItems.map((it) => {
                    const mi = menuQuery.data?.find(
                      (m) => m.id === it.menu_item_id
                    );
                    return (
                      <div key={it.id} className="flex items-center gap-3 p-4">
                        <div className="flex-1">
                          <div className="font-medium">
                            {mi?.name ?? "Item"}
                          </div>
                          <div className="text-xs text-foreground/60">
                            {it.quantity_g} g • {round2(it.calories_total)} kcal
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditOpen(it.id)}
                          className="border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
                        >
                          <Pencil className="mr-2 h-4 w-4" />
                          Editar
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => deleteItemMutation.mutate(it.id)}
                          className="border-red-600 text-red-600 hover:bg-red-600 hover:text-white"
                          disabled={deleteItemMutation.isPending}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Remover
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
              <Separator />
              <div className="flex items-center justify-between p-4">
                <div className="text-sm text-foreground/70">
                  Total do dia (calculado pelos itens)
                </div>
                <div className="text-sm font-medium">{totalFromItems} kcal</div>
              </div>
            </CardContent>
          </Card>

          {errorMsg && (
            <div className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-700">
              {errorMsg}
            </div>
          )}

          <InfoHint />
        </div>

        {/* Coluna: menu (1 coluna) */}
        <div className="space-y-4">
          <Card className="border-muted-foreground/10 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">
                Cardápio do restaurante
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!RESTAURANT_ID && (
                <div className="mb-3 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-700">
                  Defina VITE_DEFAULT_RESTAURANT_ID no seu .env.
                </div>
              )}

              <div className="mb-3">
                <Label htmlFor="search" className="sr-only">
                  Buscar
                </Label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground/50" />
                  <Input
                    id="search"
                    placeholder="Buscar prato..."
                    className="pl-9"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>

              {menuQuery.isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : filteredMenu.length === 0 ? (
                <div className="text-sm text-foreground/70">
                  Nenhum item encontrado no cardápio.
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredMenu.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between rounded-md border p-3"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium">{m.name}</div>
                        <div className="text-xs text-foreground/60">
                          {round2(m.calories_per_100g)} kcal / 100g
                        </div>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => onClickAdd(m.id)}
                        className="bg-gradient-to-tr from-orange-500 to-emerald-600 text-white hover:opacity-95"
                      >
                        <Plus className="mr-2 h-4 w-4" />
                        Adicionar
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Dialog: adicionar */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adicionar item</DialogTitle>
            <DialogDescription>
              Informe a quantidade em gramas para calcular as calorias.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="grams">Gramas</Label>
            <Input
              id="grams"
              type="number"
              min={1}
              step={1}
              value={gramsToAdd}
              onChange={(e) => setGramsToAdd(Number(e.target.value))}
            />
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => {
                if (!selectedToAdd) return;
                addItemMutation.mutate({
                  menu_item_id: selectedToAdd,
                  grams: Math.max(1, gramsToAdd | 0),
                });
                setAddOpen(false);
              }}
              className="bg-gradient-to-tr from-orange-500 to-emerald-600 text-white hover:opacity-95"
              disabled={addItemMutation.isPending}
            >
              Adicionar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: editar */}
      <Dialog open={!!editOpen} onOpenChange={(v) => !v && setEditOpen(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar quantidade</DialogTitle>
            <DialogDescription>
              Ajuste a quantidade em gramas.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="grams-edit">Gramas</Label>
            <Input
              id="grams-edit"
              type="number"
              min={1}
              step={1}
              value={gramsToEdit}
              onChange={(e) => setGramsToEdit(Number(e.target.value))}
            />
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(null)}>
              Cancelar
            </Button>
            <Button
              onClick={() => {
                if (!editOpen) return;
                updateItemMutation.mutate({
                  itemId: editOpen,
                  grams: Math.max(1, gramsToEdit | 0),
                });
              }}
              className="bg-gradient-to-tr from-orange-500 to-emerald-600 text-white hover:opacity-95"
              disabled={updateItemMutation.isPending}
            >
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* -------------------- Small UI helpers -------------------- */

function ErrorCard({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Card className="border-red-500/30 shadow-sm">
      <CardHeader>
        <CardTitle className="text-red-700">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-foreground/70">{description}</p>
        <div className="mt-4">
          <Link to="/app/user/plan">
            <Button
              variant="outline"
              className="border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Voltar ao planner
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

function InfoHint() {
  return (
    <div className="flex items-start gap-3 rounded-md border bg-muted/40 p-3 text-sm text-foreground/80">
      <Info className="mt-0.5 h-4 w-4 text-emerald-600" />
      <div>
        Para manter simples no MVP, usamos quantidades em gramas sem conversões
        de porção. O foco está no almoço; o jantar virá em breve. Os totais do
        planner serão atualizados automaticamente.
      </div>
    </div>
  );
}

/* -------------------- Utils -------------------- */

function isValidYMD(s: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(s);
}
function toYMD(d: Date) {
  return d.toISOString().slice(0, 10);
}
function addDays(d: Date, days: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + days);
  x.setHours(0, 0, 0, 0);
  return x;
}
function formatLong(ymd: string) {
  const d = new Date(ymd + "T00:00:00");
  return d.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  });
}
function round2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * Recalcula e persiste o total de calorias no dia (meal_plan_days.total_calories).
 * Chamado após qualquer CRUD de items.
 */
async function recomputeDayTotal(dayId: string) {
  // soma no cliente e atualiza na tabela
  const { data: items, error: errItems } = await supabase
    .from("meal_plan_items")
    .select("calories_total")
    .eq("meal_plan_day_id", dayId);

  if (errItems) throw errItems;
  const total = round2(
    (items ?? []).reduce((acc, it) => acc + Number(it.calories_total || 0), 0)
  );

  const { error: upErr } = await supabase
    .from("meal_plan_days")
    .update({ total_calories: total })
    .eq("id", dayId);

  if (upErr) throw upErr;
}
