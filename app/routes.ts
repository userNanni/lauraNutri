import {
  type RouteConfig,
  route,
  index,
  layout,
  prefix,
} from "@react-router/dev/routes";

export default [
  // Landing (pode redirecionar para /app/user/plan com base no perfil)
  index("./routes/home.tsx"),

  // Auth
  ...prefix("auth", [
    layout("./routes/auth/layout.tsx", [
      route("login", "./routes/auth/login.tsx"),
      //route("callback", "./routes/auth/callback.tsx"), // Supabase OAuth/magic link callback
      // Se quiser registro depois:
      // route("register", "./routes/auth/register.tsx"),
    ]),
  ]),

  // App (layouts separados para usuário e restaurante)
  ...prefix("app", [
    // Página índice de /app (pode redirecionar baseado no role)
    index("./routes/app/index.tsx"),

    layout("./routes/layouts/app.tsx", [
      // Área do Usuário
      ...prefix("user", [
        layout("./routes/app/user/layout.tsx", [
          // Índice de /app/user -> pode redirecionar para /app/user/plan
          index("./routes/app/user/index.tsx"),

          // Planner de 14 dias (cards por dia)
          route("plan", "./routes/app/user/plan/index.tsx"),

          // Detalhe do dia (default: lunch; futuramente usar ?period=lunch|dinner)
          route("plan/:date", "./routes/app/user/plan/day-detail.tsx"),

          // Histórico planejado vs realizado
          route("history", "./routes/app/user/history.tsx"),

          // Registrar refeição (foto -> IA mock -> revisão -> confirmar)
          route("log", "./routes/app/user/log.tsx"),

          // Revisão/Edição de uma ingestão específica (opcional)
          //  route("intakes/:intakeId", "./routes/app/user/intake-detail.tsx"),
        ]),
      ]),

      // Área do Restaurante
      ...prefix("restaurant", [
        layout("./routes/app/restaurant/layout.tsx", [
          // Índice de /app/restaurant -> pode redirecionar para /app/restaurant/dashboard
          index("./routes/app/restaurant/index.tsx"),

          /// Demanda dos próximos dias (agregado por item)
          route("dashboard", "./routes/app/restaurant/dashboard.tsx"),

          // CRUD simples do cardápio
          route("menu", "./routes/app/restaurant/menu.tsx"),

          // Adesão (ingerido/planejado) agregado por dia
          route("adherence", "./routes/app/restaurant/adherence.tsx"),
        ]),
      ]),
    ]),
  ]),

  // 404 (catch-all)
  route("*", "./routes/not-found.tsx"),
] satisfies RouteConfig;
