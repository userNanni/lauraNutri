import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Leaf,
  Camera,
  CalendarClock,
  CheckCircle2,
  Utensils,
  PieChart,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import * as React from "react";

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Top gradient accent */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-gradient-to-b from-orange-500/20 via-emerald-500/15 to-transparent blur-3xl"
      />

      {/* Nav */}
      <header className="relative z-10">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-tr from-orange-500 to-emerald-500 text-white shadow-sm">
              <Leaf className="h-5 w-5" />
            </div>
            <span className="font-semibold text-lg tracking-tight">
              LauraNutri
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <Link to="/auth/login">
              <Button variant="ghost" className="hover:text-foreground/90">
                Entrar
              </Button>
            </Link>
            <Link to="/app/restaurant/dashboard">
              <Button
                variant="outline"
                className="border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
              >
                Área do Restaurante
              </Button>
            </Link>
            <Link to="/auth/login">
              <Button className="bg-gradient-to-tr from-orange-500 to-emerald-600 text-white hover:opacity-95">
                Começar agora
              </Button>
            </Link>
          </div>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative z-10">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-12 md:grid-cols-2 md:py-16">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm text-foreground/80">
              <Sparkles className="h-4 w-4 text-emerald-600" />
              Planejamento de almoço com IA para self-service
            </div>

            <h1 className="text-balance text-4xl font-bold leading-tight tracking-tight md:text-5xl">
              Alimente melhor. Planeje fácil.
            </h1>

            <p className="text-pretty text-foreground/70 md:text-lg">
              Crie seu plano de almoço para 2 semanas, calcule calorias
              automaticamente com base no cardápio do restaurante e registre o
              que comeu tirando uma foto. Simples, moderno e pensado para você.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link to="/auth/login">
                <Button
                  size="lg"
                  className="bg-gradient-to-tr from-orange-500 to-emerald-600 text-white hover:opacity-95"
                >
                  Começar agora
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <a href="#como-funciona">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
                >
                  Ver como funciona
                </Button>
              </a>
            </div>

            <div className="flex items-center gap-6 pt-2 text-sm text-foreground/60">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Calorias calculadas automaticamente
              </div>
              <div className="flex items-center gap-2">
                <Camera className="h-4 w-4 text-orange-500" />
                Registro por foto com IA (mock no MVP)
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-6 -z-10 rounded-2xl bg-gradient-to-tr from-orange-500/20 to-emerald-500/20 blur-2xl" />
            <PlannerPreview />
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="relative z-10 border-t">
        <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
              Tudo o que você precisa para uma alimentação inteligente
            </h2>
            <p className="mt-2 text-foreground/70">
              Foco em almoço no MVP, pronto para evoluir para jantar depois.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <FeatureCard
              icon={<CalendarClock className="h-5 w-5 text-emerald-600" />}
              title="Planejamento de 14 dias"
              desc="Visual de cards por dia para montar seu plano de refeições rapidamente."
            />
            <FeatureCard
              icon={<PieChart className="h-5 w-5 text-orange-500" />}
              title="Calorias automáticas"
              desc="Kcal calculadas a partir do cardápio do restaurante e da quantidade em gramas."
            />
            <FeatureCard
              icon={<Camera className="h-5 w-5 text-emerald-600" />}
              title="Registro por foto (IA)"
              desc="Fotografe seu prato e receba itens e calorias estimados (mock no início)."
            />
            <FeatureCard
              icon={<Utensils className="h-5 w-5 text-orange-500" />}
              title="Painel do restaurante"
              desc="Demanda prevista por item para os próximos dias e histórico de adesão."
            />
          </div>
        </div>
      </section>

      {/* Como funciona */}
      <section
        id="como-funciona"
        className="relative z-10 border-t bg-muted/30"
      >
        <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
              Como funciona
            </h2>
            <p className="mt-2 text-foreground/70">
              Três passos para planejar, registrar e acompanhar.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <Step
              number={1}
              title="Monte seu plano"
              desc="Escolha seus pratos do cardápio do restaurante e defina as quantidades."
              accent="from-emerald-500 to-orange-500"
            />
            <Step
              number={2}
              title="Registre com uma foto"
              desc="Fotografe o que comeu. A IA estima os itens e calorias (você pode ajustar)."
              accent="from-orange-500 to-emerald-500"
            />
            <Step
              number={3}
              title="Acompanhe seu progresso"
              desc="Veja o planejado vs o realizado e encontre seu equilíbrio."
              accent="from-emerald-500 to-emerald-700"
            />
          </div>

          <div className="mt-10 flex justify-center">
            <Link to="/auth/login">
              <Button
                size="lg"
                className="bg-gradient-to-tr from-orange-500 to-emerald-600 text-white hover:opacity-95"
              >
                Criar meu plano agora
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-foreground/60 md:flex-row">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-tr from-orange-500 to-emerald-500 text-white">
              <Leaf className="h-4 w-4" />
            </div>
            <span>LauraNutri</span>
            <span className="mx-2">•</span>
            <span>Alimentação inteligente no seu dia a dia</span>
          </div>
          <div className="flex items-center gap-4">
            <a className="hover:text-foreground" href="#features">
              Recursos
            </a>
            <a className="hover:text-foreground" href="#como-funciona">
              Como funciona
            </a>
            <Link className="hover:text-foreground" to="/auth/login">
              Entrar
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* ---------- Helpers / Local components ---------- */

function FeatureCard({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <Card className="border-muted-foreground/10 shadow-sm">
      <CardContent className="flex flex-col gap-2 p-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-muted/60">
          {icon}
        </div>
        <div className="font-medium">{title}</div>
        <p className="text-sm text-foreground/70">{desc}</p>
      </CardContent>
    </Card>
  );
}

function Step({
  number,
  title,
  desc,
  accent = "from-emerald-500 to-orange-500",
}: {
  number: number;
  title: string;
  desc: string;
  accent?: string;
}) {
  return (
    <Card className="border-muted-foreground/10 shadow-sm">
      <CardContent className="p-6">
        <div className="mb-4 flex items-center gap-3">
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-tr ${accent} text-white`}
          >
            {number}
          </div>
          <div className="font-semibold">{title}</div>
        </div>
        <p className="text-sm text-foreground/70">{desc}</p>
      </CardContent>
    </Card>
  );
}

/**
 * Simple “screenshot” preview of the 14-day planner with 3 sample cards.
 * Tailored to the orange/green palette and modern SaaS feel (shadcn-like).
 */
function PlannerPreview() {
  return (
    <div className="rounded-xl border bg-card text-card-foreground shadow-xl">
      <div className="border-b p-4">
        <div className="flex items-center justify-between">
          <div className="font-medium">Seu plano de 14 dias</div>
          <div className="text-xs text-foreground/60">Almoço (MVP)</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2">
        <PreviewDayCard
          dateLabel="Hoje"
          main="Frango grelhado"
          kcal={620}
          accent="from-emerald-500 to-emerald-600"
        />
        <PreviewDayCard
          dateLabel="Amanhã"
          main="Peixe assado"
          kcal={540}
          accent="from-orange-500 to-orange-600"
        />
        <PreviewDayCard
          dateLabel="Qua"
          main="Carne magra"
          kcal={700}
          accent="from-emerald-500 to-orange-500"
        />
      </div>

      <div className="border-t p-4 text-right">
        <Link to="/app/user/plan">
          <Button variant="ghost" className="text-foreground hover:bg-muted">
            Ver planner completo
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </Link>
      </div>
    </div>
  );
}

function PreviewDayCard({
  dateLabel,
  main,
  kcal,
  accent,
}: {
  dateLabel: string;
  main: string;
  kcal: number;
  accent: string;
}) {
  return (
    <div className="flex flex-col rounded-lg border bg-muted/10 p-4">
      <div
        className={`mb-3 h-1.5 w-16 rounded-full bg-gradient-to-tr ${accent}`}
      />
      <div className="mb-1 text-xs text-foreground/60">{dateLabel}</div>
      <div className="text-sm font-medium">{main}</div>
      <div className="mt-2 text-sm text-foreground/70">{kcal} kcal</div>
      <div className="mt-4">
        <Button
          size="sm"
          variant="outline"
          className="border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
        >
          Editar dia
        </Button>
      </div>
    </div>
  );
}
