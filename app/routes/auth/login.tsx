import * as React from "react";
import { useNavigate, Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Eye,
  EyeOff,
  Loader2,
  Mail,
  Lock,
  ShieldCheck,
  LogIn,
  Image as ImageIcon,
} from "lucide-react";

// IMPORTANTE: garanta que você tenha um client do Supabase no frontend.
// Exemplo de arquivo: src/lib/supabase/client.ts
//   import { createClient } from "@supabase/supabase-js";
//   export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL!, import.meta.env.VITE_SUPABASE_ANON_KEY!);
import supabase from "@/lib/supabase";

export default function LoginPage() {
  const nav = useNavigate();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPass, setShowPass] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);
  const [info, setInfo] = React.useState<string | null>(null);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setInfo(null);
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      // Redireciona para a área do usuário por padrão no MVP
      nav("/app/user/plan", { replace: true });
    } catch (e: any) {
      setErr(e?.message ?? "Não foi possível entrar. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const handleMagicLink = async () => {
    setErr(null);
    setInfo(null);
    if (!email) {
      setErr("Informe um e-mail para enviar o link mágico.");
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw error;
      setInfo("Enviamos um link de acesso para o seu e-mail.");
    } catch (e: any) {
      setErr(e?.message ?? "Falha ao enviar link mágico.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setErr(null);
    setInfo(null);
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw error;
      // Redirecionamento ocorrerá via OAuth callback
    } catch (e: any) {
      setErr(e?.message ?? "Não foi possível iniciar o login com Google.");
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <div className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs text-foreground/80">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          Acesso seguro
        </div>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight">
          Entre na sua conta
        </h2>
        <p className="mt-1 text-sm text-foreground/70">
          Planeje seus almoços, registre com foto e acompanhe suas calorias.
        </p>
      </div>

      <form onSubmit={handleEmailLogin} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">E-mail</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground/50" />
            <Input
              id="email"
              type="email"
              required
              placeholder="voce@email.com"
              className="pl-9"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Senha</Label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground/50" />
            <Input
              id="password"
              type={showPass ? "text" : "password"}
              required
              placeholder="••••••••"
              className="pl-9 pr-9"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setShowPass((s) => !s)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-foreground/60 hover:text-foreground"
              aria-label={showPass ? "Ocultar senha" : "Mostrar senha"}
            >
              {showPass ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {err && (
          <div className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-600">
            {err}
          </div>
        )}
        {info && (
          <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700">
            {info}
          </div>
        )}

        <Button
          type="submit"
          className="w-full bg-gradient-to-tr from-orange-500 to-emerald-600 text-white hover:opacity-95"
          disabled={loading}
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Entrando...
            </>
          ) : (
            <>
              <LogIn className="mr-2 h-4 w-4" />
              Entrar
            </>
          )}
        </Button>

        <div className="flex items-center gap-2">
          <Separator className="flex-1" />
          <span className="text-xs text-foreground/60">ou</span>
          <Separator className="flex-1" />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Button
            type="button"
            variant="outline"
            className="w-full border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
            onClick={handleGoogle}
            disabled={loading}
          >
            {/* Você pode trocar por o ícone do Google oficial se preferir */}
            <ImageIcon className="mr-2 h-4 w-4" />
            Google
          </Button>

          <Button
            type="button"
            variant="outline"
            className="w-full border-orange-500 text-orange-600 hover:bg-orange-500 hover:text-white"
            onClick={handleMagicLink}
            disabled={loading}
          >
            <Mail className="mr-2 h-4 w-4" />
            Link mágico
          </Button>
        </div>
      </form>

      <p className="mt-6 text-center text-sm text-foreground/70">
        Ao continuar, você concorda com nossos{" "}
        <a
          className="text-emerald-700 underline-offset-2 hover:underline dark:text-emerald-400"
          href="#"
        >
          termos
        </a>{" "}
        e{" "}
        <a
          className="text-emerald-700 underline-offset-2 hover:underline dark:text-emerald-400"
          href="#"
        >
          política de privacidade
        </a>
        .
      </p>

      <div className="mt-3 text-center text-sm">
        <span className="text-foreground/70">É do restaurante?</span>{" "}
        <Link
          to="/app/restaurant/dashboard"
          className="text-emerald-700 underline-offset-2 hover:underline dark:text-emerald-400"
        >
          Acesse o painel
        </Link>
      </div>
    </div>
  );
}
