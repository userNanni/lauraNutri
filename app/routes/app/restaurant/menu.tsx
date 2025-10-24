import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import supabase from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BookOpenText,
  Plus,
  RefreshCw,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Upload,
  Image as ImageIcon,
  Info,
} from "lucide-react";
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog";

const RESTAURANT_ID = import.meta.env.VITE_DEFAULT_RESTAURANT_ID as
  | string
  | undefined;

type MenuItem = {
  id: string;
  restaurant_id: string;
  name: string;
  calories_per_100g: number;
  photo_url: string | null;
  is_active: boolean;
  created_at?: string;
};

export default function RestaurantsMenuPage() {
  const qc = useQueryClient();

  const [search, setSearch] = React.useState("");
  const [showInactive, setShowInactive] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const [createOpen, setCreateOpen] = React.useState(false);
  const [editItem, setEditItem] = React.useState<MenuItem | null>(null);

  const q = useQuery({
    queryKey: ["menu", RESTAURANT_ID],
    enabled: !!RESTAURANT_ID,
    queryFn: async (): Promise<MenuItem[]> => {
      if (!RESTAURANT_ID)
        throw new Error("VITE_DEFAULT_RESTAURANT_ID não configurado.");
      const { data, error } = await supabase
        .from("menu_items")
        .select(
          "id,restaurant_id,name,calories_per_100g,photo_url,is_active,created_at"
        )
        .eq("restaurant_id", RESTAURANT_ID)
        .order("name");
      if (error) throw error;
      return (data ?? []) as MenuItem[];
    },
  });

  const toggleActive = useMutation({
    mutationFn: async (payload: { id: string; is_active: boolean }) => {
      setErrorMsg(null);
      const { error } = await supabase
        .from("menu_items")
        .update({ is_active: payload.is_active })
        .eq("id", payload.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["menu"] }),
    onError: (e: any) =>
      setErrorMsg(e?.message ?? "Falha ao atualizar status."),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      setErrorMsg(null);
      const { error } = await supabase.from("menu_items").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["menu"] }),
    onError: (e: any) => setErrorMsg(e?.message ?? "Falha ao excluir item."),
  });

  const items = React.useMemo(() => {
    const list = (q.data ?? []).filter((it) =>
      it.name.toLowerCase().includes(search.trim().toLowerCase())
    );
    return showInactive ? list : list.filter((it) => it.is_active);
  }, [q.data, search, showInactive]);

  const activeCount = (q.data ?? []).filter((i) => i.is_active).length;
  const totalCount = q.data?.length ?? 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-xl border bg-card p-4 text-card-foreground shadow-sm md:p-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs text-foreground/80">
              <BookOpenText className="h-4 w-4 text-orange-500" />
              Cardápio do Restaurante
            </div>
            <h1 className="text-xl font-semibold tracking-tight md:text-2xl">
              Itens do cardápio
            </h1>
            <p className="mt-1 text-sm text-foreground/70">
              Cadastre os pratos com calorias por 100g. Ative ou desative itens
              conforme necessário.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={() => q.refetch()}
              disabled={q.isFetching}
              className="border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Atualizar
            </Button>
            <Button
              onClick={() => setCreateOpen(true)}
              className="bg-gradient-to-tr from-orange-500 to-emerald-600 text-white hover:opacity-95"
            >
              <Plus className="mr-2 h-4 w-4" />
              Novo item
            </Button>
          </div>
        </div>

        {!RESTAURANT_ID && (
          <div className="mt-4 flex items-start gap-2 rounded-md border border-yellow-500/30 bg-yellow-500/10 p-3 text-sm text-yellow-800">
            <Info className="mt-0.5 h-4 w-4" />
            Defina VITE_DEFAULT_RESTAURANT_ID no .env para gerenciar o cardápio.
          </div>
        )}
      </section>

      {/* Filtros */}
      <Card className="border-muted-foreground/10 shadow-sm">
        <CardContent className="p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <Label
                htmlFor="q"
                className="mb-1 block text-xs text-foreground/60"
              >
                Buscar item
              </Label>
              <Input
                id="q"
                placeholder="Ex.: Frango grelhado, Arroz integral..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="flex items-end gap-2">
              <label className="inline-flex h-10 items-center gap-2 rounded-md border px-3 text-sm">
                <input
                  type="checkbox"
                  className="h-4 w-4"
                  checked={showInactive}
                  onChange={(e) => setShowInactive(e.target.checked)}
                />
                Mostrar inativos
              </label>
              <div className="ml-auto text-xs text-foreground/60 self-center">
                Ativos: <span className="font-medium">{activeCount}</span> /{" "}
                {totalCount}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabela */}
      <Card className="border-muted-foreground/10 shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Lista de itens</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Separator />
          {q.isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="p-6 text-sm text-foreground/70">
              Nenhum item encontrado.
            </div>
          ) : (
            <div className="divide-y">
              <HeaderRow />
              {items.map((it) => (
                <Row
                  key={it.id}
                  item={it}
                  onEdit={() => setEditItem(it)}
                  onToggle={() =>
                    toggleActive.mutate({ id: it.id, is_active: !it.is_active })
                  }
                  onDelete={() => {
                    if (confirm("Tem certeza que deseja excluir este item?")) {
                      del.mutate(it.id);
                    }
                  }}
                  disableActions={toggleActive.isPending || del.isPending}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {errorMsg && (
        <div className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Dialogs */}
      <CreateDialog open={createOpen} onOpenChange={setCreateOpen} />
      {editItem && (
        <EditDialog
          item={editItem}
          onOpenChange={(v) => !v && setEditItem(null)}
        />
      )}

      {/* Hint */}
      <div className="flex items-start gap-3 rounded-md border bg-muted/40 p-3 text-sm text-foreground/80">
        <Info className="mt-0.5 h-4 w-4 text-emerald-600" />
        <div>
          Dica: para fotos dos pratos, crie um bucket público no Supabase
          Storage chamado <b>menu</b>. O upload aqui gera uma URL pública
          automaticamente.
        </div>
      </div>
    </div>
  );
}

/* -------------------- Table rows -------------------- */

function HeaderRow() {
  return (
    <div className="grid grid-cols-12 gap-2 px-4 py-2 text-xs font-medium text-foreground/60">
      <div className="col-span-1">Foto</div>
      <div className="col-span-5 sm:col-span-5">Nome</div>
      <div className="col-span-3 sm:col-span-3 text-right">kcal / 100g</div>
      <div className="col-span-1 text-center">Status</div>
      <div className="col-span-2 text-right">Ações</div>
    </div>
  );
}

function Row({
  item,
  onEdit,
  onToggle,
  onDelete,
  disableActions,
}: {
  item: MenuItem;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
  disableActions?: boolean;
}) {
  return (
    <div className="grid grid-cols-12 items-center gap-2 px-4 py-2 text-sm">
      <div className="col-span-1">
        <div className="aspect-square w-10 overflow-hidden rounded border bg-muted/40">
          {item.photo_url ? (
            <img
              src={item.photo_url}
              alt={item.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-foreground/50">
              <ImageIcon className="h-4 w-4" />
            </div>
          )}
        </div>
      </div>
      <div className="col-span-5 truncate">{item.name}</div>
      <div className="col-span-3 text-right">
        {round2(item.calories_per_100g)} kcal
      </div>
      <div className="col-span-1 text-center">
        {item.is_active ? (
          <span className="inline-flex items-center gap-1 rounded bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-700">
            <Eye className="h-3.5 w-3.5" /> Ativo
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded bg-foreground/10 px-2 py-0.5 text-xs text-foreground/70">
            <EyeOff className="h-3.5 w-3.5" /> Inativo
          </span>
        )}
      </div>
      <div className="col-span-2">
        <div className="flex justify-end gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={onEdit}
            disabled={disableActions}
            className="border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
          >
            <Pencil className="mr-2 h-4 w-4" />
            Editar
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={onToggle}
            disabled={disableActions}
          >
            {item.is_active ? (
              <>
                <EyeOff className="mr-2 h-4 w-4" /> Desativar
              </>
            ) : (
              <>
                <Eye className="mr-2 h-4 w-4" /> Ativar
              </>
            )}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={onDelete}
            disabled={disableActions}
            className="border-red-600 text-red-600 hover:bg-red-600 hover:text-white"
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Excluir
          </Button>
        </div>
      </div>
    </div>
  );
}

/* -------------------- Create Dialog -------------------- */

function CreateDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const qc = useQueryClient();
  const [name, setName] = React.useState("");
  const [kcal, setKcal] = React.useState<number | "">("");
  const [photoUrl, setPhotoUrl] = React.useState("");
  const [file, setFile] = React.useState<File | null>(null);
  const [err, setErr] = React.useState<string | null>(null);

  const create = useMutation({
    mutationFn: async () => {
      setErr(null);
      if (!RESTAURANT_ID)
        throw new Error("VITE_DEFAULT_RESTAURANT_ID não configurado.");
      if (!name.trim()) throw new Error("Informe o nome do item.");
      const kcalNum = typeof kcal === "number" ? kcal : Number(kcal);
      if (!kcalNum || kcalNum <= 0)
        throw new Error("Informe kcal/100g válido.");

      // upload opcional
      let finalPhotoUrl = photoUrl.trim() || null;
      if (file) {
        const path = `${RESTAURANT_ID}/menu/${Date.now()}-${sanitizeName(file.name)}`;
        const { error: upErr } = await supabase.storage
          .from("menu")
          .upload(path, file, {
            cacheControl: "3600",
            upsert: false,
          });
        if (upErr) throw upErr;
        const { data } = supabase.storage.from("menu").getPublicUrl(path);
        finalPhotoUrl = data.publicUrl;
      }

      const { error } = await supabase.from("menu_items").insert({
        restaurant_id: RESTAURANT_ID,
        name: name.trim(),
        calories_per_100g: round2(kcalNum),
        photo_url: finalPhotoUrl,
        is_active: true,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["menu"] });
      onOpenChange(false);
      setName("");
      setKcal("");
      setPhotoUrl("");
      setFile(null);
    },
    onError: (e: any) => setErr(e?.message ?? "Falha ao criar item."),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo item do cardápio</DialogTitle>
          <DialogDescription>
            Cadastre um prato com calorias por 100g.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <Label htmlFor="name">Nome</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="kcal">kcal por 100g</Label>
            <Input
              id="kcal"
              type="number"
              min={1}
              step={1}
              value={kcal}
              onChange={(e) =>
                setKcal(e.target.value === "" ? "" : e.target.valueAsNumber)
              }
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-1">
              <Label htmlFor="photo">Foto (URL opcional)</Label>
              <Input
                id="photo"
                placeholder="https://…"
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
              />
            </div>
            <div className="col-span-1">
              <Label className="mb-1 block">ou Upload</Label>
              <label className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-md border px-3 text-sm hover:bg-muted/50">
                <Upload className="h-4 w-4" />
                Selecionar arquivo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </label>
              {file && (
                <div className="mt-1 truncate text-xs text-foreground/60">
                  {file.name}
                </div>
              )}
            </div>
          </div>

          {err && (
            <div className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-700">
              {err}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={() => create.mutate()}
            disabled={create.isPending}
            className="bg-gradient-to-tr from-orange-500 to-emerald-600 text-white hover:opacity-95"
          >
            Criar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* -------------------- Edit Dialog -------------------- */

function EditDialog({
  item,
  onOpenChange,
}: {
  item: MenuItem;
  onOpenChange: (v: boolean) => void;
}) {
  const qc = useQueryClient();

  const [name, setName] = React.useState(item.name);
  const [kcal, setKcal] = React.useState<number | "">(item.calories_per_100g);
  const [photoUrl, setPhotoUrl] = React.useState(item.photo_url ?? "");
  const [file, setFile] = React.useState<File | null>(null);
  const [err, setErr] = React.useState<string | null>(null);

  const update = useMutation({
    mutationFn: async () => {
      setErr(null);
      const kcalNum = typeof kcal === "number" ? kcal : Number(kcal);
      if (!name.trim()) throw new Error("Informe o nome do item.");
      if (!kcalNum || kcalNum <= 0)
        throw new Error("Informe kcal/100g válido.");

      let finalPhotoUrl = photoUrl.trim() || null;
      if (file) {
        const path = `${item.restaurant_id}/menu/${item.id}-${Date.now()}-${sanitizeName(file.name)}`;
        const { error: upErr } = await supabase.storage
          .from("menu")
          .upload(path, file, {
            cacheControl: "3600",
            upsert: false,
          });
        if (upErr) throw upErr;
        const { data } = supabase.storage.from("menu").getPublicUrl(path);
        finalPhotoUrl = data.publicUrl;
      }

      const { error } = await supabase
        .from("menu_items")
        .update({
          name: name.trim(),
          calories_per_100g: round2(kcalNum),
          photo_url: finalPhotoUrl,
        })
        .eq("id", item.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["menu"] });
      onOpenChange(false);
    },
    onError: (e: any) => setErr(e?.message ?? "Falha ao atualizar item."),
  });

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar item</DialogTitle>
          <DialogDescription>
            Atualize as informações do prato.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <Label htmlFor="name-e">Nome</Label>
            <Input
              id="name-e"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="kcal-e">kcal por 100g</Label>
            <Input
              id="kcal-e"
              type="number"
              min={1}
              step={1}
              value={kcal}
              onChange={(e) =>
                setKcal(e.target.value === "" ? "" : e.target.valueAsNumber)
              }
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-1">
              <Label htmlFor="photo-e">Foto (URL)</Label>
              <Input
                id="photo-e"
                placeholder="https://…"
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
              />
              {item.photo_url && (
                <div className="mt-2 inline-flex items-center gap-2 text-xs text-foreground/60">
                  <span>Atual:</span>
                  <a
                    href={item.photo_url}
                    target="_blank"
                    rel="noreferrer"
                    className="truncate text-emerald-700 underline"
                  >
                    {item.photo_url}
                  </a>
                </div>
              )}
            </div>
            <div className="col-span-1">
              <Label className="mb-1 block">ou Upload</Label>
              <label className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-md border px-3 text-sm hover:bg-muted/50">
                <Upload className="h-4 w-4" />
                Selecionar arquivo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </label>
              {file && (
                <div className="mt-1 truncate text-xs text-foreground/60">
                  {file.name}
                </div>
              )}
            </div>
          </div>

          {err && (
            <div className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-700">
              {err}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={() => update.mutate()}
            disabled={update.isPending}
            className="bg-gradient-to-tr from-orange-500 to-emerald-600 text-white hover:opacity-95"
          >
            Salvar alterações
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* -------------------- Utils -------------------- */

function round2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
function sanitizeName(name: string) {
  return name.replace(/[^\w.\-]/g, "_").slice(0, 120);
}
