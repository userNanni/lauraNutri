import * as React from "react";
import { Link, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Loader2, Calendar, ArrowRight } from "lucide-react";

export default function UserIndex() {
  const nav = useNavigate();

  React.useEffect(() => {
    // Redireciona imediatamente para o planner de 14 dias
    nav("/app/user/plan", { replace: true });
  }, [nav]);

  // Fallback visual rápido (aparece por um instante em conexões lentas)
  return (
    <div className="relative flex min-h-[50vh] flex-col items-center justify-center text-center">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[260px] bg-gradient-to-b from-orange-500/20 via-emerald-500/15 to-transparent blur-3xl"
      />

      <div className="relative z-10">
        <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-tr from-orange-500 to-emerald-600 text-white shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
        <h1 className="text-xl font-semibold tracking-tight">
          Redirecionando...
        </h1>
        <p className="mt-2 text-sm text-foreground/70">
          Indo para o seu Planner de 14 dias.
        </p>

        <div className="mt-6 flex items-center justify-center gap-3">
          <Link to="/app/user/plan">
            <Button
              variant="outline"
              className="border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
            >
              <Calendar className="mr-2 h-4 w-4" />
              Abrir Planner
            </Button>
          </Link>
          <Link to="/auth/login">
            <Button className="bg-gradient-to-tr from-orange-500 to-emerald-600 text-white hover:opacity-95">
              Área de Login
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
