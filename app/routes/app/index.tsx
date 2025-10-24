import * as React from "react";
import { useNavigate, Link } from "react-router";
import { Loader2, ArrowRight } from "lucide-react";
import supabase from "@/lib/supabase";
import { Button } from "@/components/ui/button";

export default function AppIndex() {
  const nav = useNavigate();
  const [message, setMessage] = React.useState("Preparando seu espaço...");
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    let mounted = true;

    const run = async () => {
      try {
        setFailed(false);
        setMessage("Verificando sua sessão...");

        const {
          data: { session },
          error: sessionErr,
        } = await supabase.auth.getSession();

        if (sessionErr) throw sessionErr;

        if (!session) {
          nav("/auth/login", { replace: true });
          return;
        }

        setMessage("Carregando seu perfil...");

        // Tente buscar o perfil para decidir a área (usuário x restaurante)
        const { data: profile, error: profErr } = await supabase
          .from("profiles")
          .select("role")
          .eq("user_id", session.user.id)
          .maybeSingle();

        if (profErr) {
          // Se a tabela ainda não existir no MVP, caia para o fluxo do usuário
          console.warn(
            "Perfil indisponível. Indo para área do usuário.",
            profErr
          );
        }

        const role = profile?.role as
          | "customer"
          | "restaurant_admin"
          | "restaurant_staff"
          | "super_admin"
          | undefined;

        if (
          role === "restaurant_admin" ||
          role === "restaurant_staff" ||
          role === "super_admin"
        ) {
          nav("/app/restaurant/dashboard", { replace: true });
        } else {
          nav("/app/user/plan", { replace: true });
        }
      } catch (e) {
        console.error(e);
        if (mounted) {
          setFailed(true);
          setMessage("Não foi possível redirecionar automaticamente.");
        }
      }
    };

    run();

    return () => {
      mounted = false;
    };
  }, [nav]);

  return (
    <div className="relative flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      {/* Top glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[320px] bg-gradient-to-b from-orange-500/20 via-emerald-500/15 to-transparent blur-3xl"
      />

      <div className="relative z-10">
        {!failed ? (
          <>
            <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-tr from-orange-500 to-emerald-600 text-white shadow-sm">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
            <h1 className="text-xl font-semibold tracking-tight">LauraNutri</h1>
            <p className="mt-2 text-sm text-foreground/70">{message}</p>

            <div className="mt-6 flex items-center justify-center gap-3">
              <Link to="/app/user/plan">
                <Button
                  variant="outline"
                  className="border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
                >
                  Ir para o Planner
                </Button>
              </Link>
              <Link to="/auth/login">
                <Button className="bg-gradient-to-tr from-orange-500 to-emerald-600 text-white hover:opacity-95">
                  Área de Login
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </>
        ) : (
          <>
            <h1 className="text-xl font-semibold tracking-tight">Ops!</h1>
            <p className="mt-2 text-sm text-foreground/70">{message}</p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <Link to="/app/user/plan">
                <Button
                  variant="outline"
                  className="border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
                >
                  Ir para o Planner
                </Button>
              </Link>
              <Link to="/auth/login">
                <Button className="bg-gradient-to-tr from-orange-500 to-emerald-600 text-white hover:opacity-95">
                  Tentar Login
                </Button>
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
