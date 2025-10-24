import * as React from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import supabase from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Camera,
  Upload,
  Wand2,
  Save,
  CheckCircle2,
  Plus,
  Trash2,
  Clock,
  Image as ImageIcon,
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
  is_active: boolean;
};

type DraftItem = {
  uid: string; // local id
  menu_item_id: string | null;
  grams: number;
  calories_total: number;
};

export default function UserLogPage() {
  const [file, setFile] = React.useState<File | null>(null);
  const [preview, setPreview] = React.useState<string | null>(null);
  const [items, setItems] = React.useState<DraftItem[]>([]);
  const [notes, setNotes] = React.useState("");
  const [date, setDate] = React.useState(toYMD(new Date()));
  const [time, setTime] = React.useState(toHM(new Date()));
  const [period] = React.useState<Period>("lunch"); // MVP: almoço
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  // Carrega cardápio ativo do restaurante padrão
  const menuQuery = useQuery({
    queryKey: ["menu", RESTAURANT_ID],
    enabled: !!RESTAURANT_ID,
    queryFn: async (): Promise<MenuItem[]> => {
      if (!RESTAURANT_ID)
        throw new Error("VITE_DEFAULT_RESTAURANT_ID não configurado.");
      const { data, error } = await supabase
        .from("menu_items")
        .select("id,name,calories_per_100g,is_active")
        .eq("restaurant_id", RESTAURANT_ID)
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return (data ?? []) as MenuItem[];
    },
  });

  // Preview da imagem
  React.useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Mock de “IA” (gera alguns itens com base no cardápio)
  const analyzeMutation = useMutation({
    mutationFn: async () => {
      setErrorMsg(null);
      if (!file) throw new Error("Selecione ou capture uma foto primeiro.");
      const menu = menuQuery.data ?? [];
      if (menu.length === 0)
        throw new Error("Cardápio vazio ou não carregado.");
      await sleep(750); // simula latência

      const guess = mockDetectItemsFromFilename(file.name, menu);
      const drafted = guess.map((g) => ({
        uid: cryptoRandomId(),
        menu_item_id: g.id,
        grams: g.grams,
        calories_total: round2((g.grams * g.calories_per_100g) / 100),
      }));
      setItems(drafted);
    },
    onError: (e: any) => setErrorMsg(e?.message ?? "Falha ao analisar imagem."),
  });

  // Salvar ingestão (rascunho/confirmado)
  const saveMutation = useMutation({
    mutationFn: async (status: "draft" | "confirmed") => {
      setErrorMsg(null);
      // Sessão
      const {
        data: { session },
        error: sErr,
      } = await supabase.auth.getSession();
      if (sErr) throw sErr;
      const userId = session?.user?.id;
      if (!userId) throw new Error("Sessão expirada. Faça login novamente.");

      // Upload opcional da foto para Storage
      // Pré-requisito: bucket 'intakes' criado no Supabase Storage e público (ou gere signed URL).
      let photo_url: string | null = null;
      if (file) {
        const path = `${userId}/${date}/${Date.now()}-${sanitizeName(file.name)}`;
        const { error: upErr } = await supabase.storage
          .from("intakes")
          .upload(path, file, {
            cacheControl: "3600",
            upsert: false,
          });
        if (upErr) throw upErr;
        const { data } = supabase.storage.from("intakes").getPublicUrl(path);
        photo_url = data.publicUrl;
      }

      // Agrega calorias
      const total = round2(
        items.reduce((a, it) => a + Number(it.calories_total || 0), 0)
      );

      // Cria food_intakes
      const occurred_at = `${date}T${time}:00`;
      const { data: intake, error: insErr } = await supabase
        .from("food_intakes")
        .insert({
          user_id: userId,
          occurred_at,
          total_calories: total,
          status,
          photo_url,
          period, // se existir essa coluna; senão remova
          notes: notes || null, // se existir; senão remova
        } as any)
        .select("id")
        .single();
      if (insErr) throw insErr;

      // Cria itens
      const rows = items.map((it) => ({
        food_intake_id: intake.id,
        menu_item_id: it.menu_item_id,
        quantity_g: it.grams,
        calories_total: it.calories_total,
      }));
      if (rows.length > 0) {
        const { error: itErr } = await supabase
          .from("food_intake_items")
          .insert(rows);
        if (itErr) throw itErr;
      }

      return intake.id as string;
    },
  });

  const totalCalories = round2(
    items.reduce((a, it) => a + (it.calories_total || 0), 0)
  );

  const onChangeItem = (uid: string, patch: Partial<DraftItem>) => {
    setItems((prev) =>
      prev.map((it) =>
        it.uid === uid
          ? recomputeCalories({ ...it, ...patch }, menuQuery.data)
          : it
      )
    );
  };

  const onAddManual = () => {
    setItems((prev) => [
      ...prev,
      recomputeCalories(
        {
          uid: cryptoRandomId(),
          menu_item_id: null,
          grams: 100,
          calories_total: 0,
        },
        menuQuery.data
      ),
    ]);
  };

  const onRemove = (uid: string) => {
    setItems((prev) => prev.filter((it) => it.uid !== uid));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-xl border bg-card p-4 text-card-foreground shadow-sm md:p-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs text-foreground/80">
              <Camera className="h-4 w-4 text-emerald-600" />
              Registrar refeição • Almoço
            </div>
            <h2 className="text-xl font-semibold tracking-tight md:text-2xl">
              Foto + IA (mock)
            </h2>
            <p className="mt-1 text-sm text-foreground/70">
              Envie uma foto do seu prato. A IA (mock) sugere os itens; você
              pode ajustar quantidades antes de salvar.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:w-auto sm:grid-cols-2">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-foreground/60" />
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <Input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* Upload / Preview */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <Card className="border-muted-foreground/10 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Imagem da refeição</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="mb-3 grid grid-cols-2 gap-2">
                <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-muted/50">
                  <Upload className="h-4 w-4" />
                  Selecionar
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  />
                </label>
                {/* Em muitos mobiles isso abre a câmera */}
                <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-muted/50">
                  <Camera className="h-4 w-4" />
                  Capturar
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  />
                </label>
              </div>

              <div className="aspect-video overflow-hidden rounded-md border bg-muted/40">
                {preview ? (
                  <img
                    src={preview}
                    alt="Pré-visualização"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-foreground/60">
                    <ImageIcon className="mr-2 h-5 w-5" />
                    Sem imagem
                  </div>
                )}
              </div>

              <Button
                onClick={() => analyzeMutation.mutate()}
                disabled={
                  !file || analyzeMutation.isPending || menuQuery.isLoading
                }
                className="mt-4 w-full bg-gradient-to-tr from-orange-500 to-emerald-600 text-white hover:opacity-95"
              >
                <Wand2 className="mr-2 h-4 w-4" />
                {analyzeMutation.isPending
                  ? "Analisando..."
                  : "Analisar com IA (mock)"}
              </Button>

              {errorMsg && (
                <div className="mt-3 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-700">
                  {errorMsg}
                </div>
              )}

              <div className="mt-3 flex items-start gap-2 text-xs text-foreground/70">
                <Info className="mt-0.5 h-4 w-4 text-emerald-600" />
                <span>
                  Este é um mock local. Em produção, você poderá conectar um
                  modelo de visão para reconhecimento de alimentos.
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Itens detectados / edição */}
        <div className="lg:col-span-2">
          <Card className="border-muted-foreground/10 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Itens da refeição</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Separator />
              {menuQuery.isLoading ? (
                <div className="space-y-2 p-4">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : items.length === 0 ? (
                <div className="p-6 text-sm text-foreground/70">
                  Nenhum item ainda. Use “Analisar com IA (mock)” ou adicione
                  manualmente.
                </div>
              ) : (
                <div className="divide-y">
                  {items.map((it) => {
                    const menu = menuQuery.data ?? [];
                    const current =
                      menu.find((m) => m.id === it.menu_item_id) || null;
                    return (
                      <div
                        key={it.uid}
                        className="grid gap-3 p-4 sm:grid-cols-12"
                      >
                        <div className="sm:col-span-6">
                          <Label className="mb-1 block text-xs text-foreground/60">
                            Item
                          </Label>
                          <select
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                            value={it.menu_item_id ?? ""}
                            onChange={(e) =>
                              onChangeItem(it.uid, {
                                menu_item_id: e.target.value || null,
                              })
                            }
                          >
                            <option value="">
                              {current ? current.name : "Selecione um item..."}
                            </option>
                            {(menu ?? []).map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name} • {round2(m.calories_per_100g)}{" "}
                                kcal/100g
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="sm:col-span-3">
                          <Label
                            htmlFor={`g-${it.uid}`}
                            className="mb-1 block text-xs text-foreground/60"
                          >
                            Gramas
                          </Label>
                          <Input
                            id={`g-${it.uid}`}
                            type="number"
                            min={1}
                            step={1}
                            value={it.grams}
                            onChange={(e) =>
                              onChangeItem(it.uid, {
                                grams: Math.max(1, e.target.valueAsNumber || 0),
                              })
                            }
                          />
                        </div>
                        <div className="flex items-end justify-between sm:col-span-3">
                          <div>
                            <div className="mb-1 text-xs text-foreground/60">
                              Calorias
                            </div>
                            <div className="font-medium">
                              {round2(it.calories_total)} kcal
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => onRemove(it.uid)}
                            className="border-red-600 text-red-600 hover:bg-red-600 hover:text-white"
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Remover
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center justify-between p-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onAddManual}
                  className="border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Adicionar item
                </Button>
                <div className="text-sm">
                  Total:{" "}
                  <span className="font-semibold">{totalCalories} kcal</span>
                </div>
              </div>

              <Separator />
              <div className="grid gap-3 p-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Label
                    htmlFor="notes"
                    className="mb-1 block text-xs text-foreground/60"
                  >
                    Observações (opcional)
                  </Label>
                  <Textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ex.: refrigerante zero, sobremesa pequena, sem salada..."
                  />
                </div>
              </div>

              <Separator />
              <div className="flex flex-col gap-2 p-4 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  disabled={saveMutation.isPending || items.length === 0}
                  onClick={() => saveMutation.mutate("draft")}
                >
                  <Save className="mr-2 h-4 w-4" />
                  Salvar como rascunho
                </Button>
                <Button
                  type="button"
                  disabled={saveMutation.isPending || items.length === 0}
                  onClick={() => saveMutation.mutate("confirmed")}
                  className="bg-gradient-to-tr from-orange-500 to-emerald-600 text-white hover:opacity-95"
                >
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Confirmar ingestão
                </Button>
              </div>

              {saveMutation.isPending && (
                <div className="p-4 text-sm text-foreground/70">
                  Salvando...
                </div>
              )}
              {saveMutation.isSuccess && (
                <div className="p-4 text-sm text-emerald-700">
                  Ingestão salva! Você pode conferir em Histórico.
                </div>
              )}
              {saveMutation.isError && (
                <div className="p-4 text-sm text-red-700">
                  {(saveMutation.error as any)?.message ??
                    "Falha ao salvar ingestão."}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

/* -------------------- Helpers -------------------- */

function recomputeCalories(d: DraftItem, menu?: MenuItem[] | null): DraftItem {
  const mi = (menu ?? []).find((m) => m.id === d.menu_item_id);
  const kcal100 = mi?.calories_per_100g ?? 0;
  return { ...d, calories_total: round2((d.grams * kcal100) / 100) };
}

// Mock simples: tenta adivinhar itens pelo nome do arquivo; senão, seleciona aleatórios
function mockDetectItemsFromFilename(filename: string, menu: MenuItem[]) {
  const base = filename.toLowerCase();
  const picks: { id: string; grams: number; calories_per_100g: number }[] = [];
  const tryMatch = (kw: string) =>
    menu.find((m) => m.name.toLowerCase().includes(kw));

  const keywords = [
    "salada",
    "arroz",
    "feij",
    "frango",
    "bife",
    "peixe",
    "massa",
    "batata",
    "ovo",
  ];
  for (const kw of keywords) {
    if (base.includes(kw)) {
      const mi = tryMatch(kw);
      if (mi && !picks.find((p) => p.id === mi.id)) {
        picks.push({
          id: mi.id,
          grams: randomInt(80, 220),
          calories_per_100g: mi.calories_per_100g,
        });
      }
    }
  }
  // Se não achou nada, pega até 2 aleatórios
  if (picks.length === 0) {
    const shuffled = [...menu]
      .sort(() => Math.random() - 0.5)
      .slice(0, Math.min(2, menu.length));
    for (const mi of shuffled) {
      picks.push({
        id: mi.id,
        grams: randomInt(100, 250),
        calories_per_100g: mi.calories_per_100g,
      });
    }
  }
  // Limita a 4 itens
  return picks.slice(0, 4);
}

function cryptoRandomId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return (crypto as any).randomUUID();
  }
  return Math.random().toString(36).slice(2);
}

function round2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
function toYMD(d: Date) {
  return d.toISOString().slice(0, 10);
}
function toHM(d: Date) {
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}
function randomInt(a: number, b: number) {
  return Math.floor(Math.random() * (b - a + 1)) + a;
}
function sleep(ms: number) {
  return new Promise((res) => setTimeout(res, ms));
}
function sanitizeName(name: string) {
  return name.replace(/[^\w.\-]/g, "_").slice(0, 120);
}
