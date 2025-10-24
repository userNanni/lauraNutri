import * as React from "react";
import {
  Outlet,
  NavLink,
  Link,
  useNavigate,
  useLocation,
} from "react-router";
import {
  Leaf,
  Menu as MenuIcon,
  Calendar,
  History,
  Camera,
  Utensils,
  BarChart2,
  LogOut,
  LayoutGrid,
  User as UserIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

import supabase from "@/lib/supabase";
import { ModeToggle } from "~/components/theme-toggle";

type Role =
  | "customer"
  | "restaurant_admin"
  | "restaurant_staff"
  | "super_admin";

export default function AppLayout() {
  const nav = useNavigate();
  const { pathname } = useLocation();

  const [email, setEmail] = React.useState<string | null>(null);
  const [role, setRole] = React.useState<Role | null>(null);
  const [loading, setLoading] = React.useState(true);

  const isUserArea = pathname.startsWith("/app/user");
  const isRestaurantArea = pathname.startsWith("/app/restaurant");

  React.useEffect(() => {
    let mounted = true;

    const load = async () => {
      setLoading(true);
      try {
        const { data: sess } = await supabase.auth.getSession();
        const user = sess.session?.user ?? null;
        if (!user) {
          nav("/auth/login", { replace: true });
          return;
        }
        if (!mounted) return;

        setEmail(user.email ?? null);

        // Tenta carregar o perfil (se ainda não existir no MVP, caia como 'customer')
        const { data: profile, error } = await supabase
          .from("profiles")
          .select("role")
          .eq("user_id", user.id)
          .maybeSingle();

        if (error) {
          console.warn(
            "Falha ao carregar perfil, assumindo 'customer':",
            error.message
          );
          setRole("customer");
        } else {
          setRole((profile?.role as Role) ?? "customer");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();

    return () => {
      mounted = false;
    };
  }, [nav]);

  const initials = React.useMemo(() => {
    if (!email) return "LN";
    const [name] = email.split("@");
    return name?.slice(0, 2)?.toUpperCase() || "U";
  }, [email]);

  const signOut = async () => {
    await supabase.auth.signOut();
    nav("/auth/login", { replace: true });
  };

  const NavItem = ({
    to,
    icon,
    children,
    end = false,
  }: {
    to: string;
    icon?: React.ReactNode;
    children: React.ReactNode;
    end?: boolean;
  }) => (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        [
          "inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors",
          isActive
            ? "bg-emerald-600 text-white"
            : "text-foreground/80 hover:bg-muted hover:text-foreground",
        ].join(" ")
      }
    >
      {icon}
      {children}
    </NavLink>
  );

  const AreaTabs = () => (
    <div className="hidden items-center gap-1 md:flex">
      <NavLink
        to="/app/user/plan"
        className={({ isActive }) =>
          [
            "rounded-full px-3 py-1.5 text-sm transition-colors",
            isActive || isUserArea
              ? "bg-gradient-to-tr from-orange-500 to-emerald-600 text-white"
              : "text-foreground/80 hover:bg-muted hover:text-foreground",
          ].join(" ")
        }
      >
        Usuário
      </NavLink>
      <NavLink
        to="/app/restaurant/dashboard"
        className={({ isActive }) =>
          [
            "rounded-full px-3 py-1.5 text-sm transition-colors",
            isActive || isRestaurantArea
              ? "bg-gradient-to-tr from-emerald-600 to-orange-500 text-white"
              : "text-foreground/80 hover:bg-muted hover:text-foreground",
          ].join(" ")
        }
      >
        Restaurante
      </NavLink>
    </div>
  );

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      {/* Top glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[320px] bg-gradient-to-b from-orange-500/20 via-emerald-500/15 to-transparent blur-3xl"
      />

      {/* Header */}
      <header className="relative z-20 border-b bg-background/60 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          {/* Left: brand + tabs */}
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-tr from-orange-500 to-emerald-600 text-white shadow-sm">
                <Leaf className="h-5 w-5" />
              </div>
              <span className="font-semibold tracking-tight">LauraNutri</span>
            </Link>

            <Separator
              orientation="vertical"
              className="mx-1 hidden h-6 md:block"
            />
            <AreaTabs />
          </div>

          {/* Right: user / mobile */}
          <div className="flex items-center gap-2">
            {/* Mobile menu */}
            <div className="md:hidden">
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="outline" size="icon">
                    <MenuIcon className="h-4 w-4" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-80 p-0">
                  <MobileNav
                    role={role}
                    email={email}
                    onSignOut={signOut}
                    isUserArea={isUserArea}
                    isRestaurantArea={isRestaurantArea}
                  />
                </SheetContent>
              </Sheet>
            </div>
            <ModeToggle/>
            {/* Desktop user menu */}
            <div className="hidden items-center gap-2 md:flex">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="gap-2">
                    <Avatar className="h-6 w-6">
                      <AvatarImage alt={email ?? "user"} />
                      <AvatarFallback className="bg-muted text-foreground/80">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <span className="max-w-[180px] truncate text-sm">
                      {email ?? "Conta"}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>Minha conta</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link
                      to="/app/user/plan"
                      className="flex items-center gap-2"
                    >
                      <LayoutGrid className="h-4 w-4" />
                      Área do Usuário
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link
                      to="/app/restaurant/dashboard"
                      className="flex items-center gap-2"
                    >
                      <Utensils className="h-4 w-4" />
                      Painel do Restaurante
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={signOut}
                    className="text-red-600 focus:text-red-600"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Sair
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>

        {/* Subnav (desktop) */}
        <div className="relative hidden border-t md:block">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2">
            {isUserArea ? <UserSubnav /> : <RestaurantSubnav />}
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="relative z-10">
        <div className="mx-auto max-w-6xl px-4 py-6 md:py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

/* -------------------- Subnavs -------------------- */

function UserSubnav() {
  return (
    <div className="flex items-center gap-1">
      <NavItem to="/app/user/plan" icon={<Calendar className="h-4 w-4" />}>
        Planner
      </NavItem>
      <NavItem to="/app/user/history" icon={<History className="h-4 w-4" />}>
        Histórico
      </NavItem>
      <NavItem to="/app/user/log" icon={<Camera className="h-4 w-4" />}>
        Registrar refeição
      </NavItem>
    </div>
  );
}

function RestaurantSubnav() {
  return (
    <div className="flex items-center gap-1">
      <NavItem
        to="/app/restaurant/dashboard"
        icon={<Utensils className="h-4 w-4" />}
      >
        Dashboard
      </NavItem>
      <NavItem
        to="/app/restaurant/menu"
        icon={<LayoutGrid className="h-4 w-4" />}
      >
        Cardápio
      </NavItem>
      <NavItem
        to="/app/restaurant/adherence"
        icon={<BarChart2 className="h-4 w-4" />}
      >
        Adesão
      </NavItem>
    </div>
  );
}

/* -------------------- Reusable -------------------- */

function NavItem({
  to,
  icon,
  children,
  end = false,
}: {
  to: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  end?: boolean;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        [
          "inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors",
          isActive
            ? "bg-emerald-600 text-white"
            : "text-foreground/80 hover:bg-muted hover:text-foreground",
        ].join(" ")
      }
    >
      {icon}
      {children}
    </NavLink>
  );
}

function MobileNav({
  role,
  email,
  onSignOut,
  isUserArea,
  isRestaurantArea,
}: {
  role: Role | null;
  email: string | null;
  onSignOut: () => void;
  isUserArea: boolean;
  isRestaurantArea: boolean;
}) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-4 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-tr from-orange-500 to-emerald-600 text-white shadow-sm">
          <Leaf className="h-5 w-5" />
        </div>
        <div className="flex flex-col">
          <span className="font-semibold">LauraNutri</span>
          <span className="text-xs text-foreground/60">{email ?? "Conta"}</span>
        </div>
      </div>
      <Separator />

      <div className="p-4">
        <div className="mb-2 text-xs font-medium uppercase text-foreground/60">
          Área
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/app/user/plan"
            className={[
              "flex-1 rounded-md px-3 py-2 text-center text-sm",
              isUserArea
                ? "bg-gradient-to-tr from-orange-500 to-emerald-600 text-white"
                : "bg-muted text-foreground/80",
            ].join(" ")}
          >
            Usuário
          </Link>
          <Link
            to="/app/restaurant/dashboard"
            className={[
              "flex-1 rounded-md px-3 py-2 text-center text-sm",
              isRestaurantArea
                ? "bg-gradient-to-tr from-emerald-600 to-orange-500 text-white"
                : "bg-muted text-foreground/80",
            ].join(" ")}
          >
            Restaurante
          </Link>
        </div>

        <Separator className="my-4" />

        {isUserArea ? (
          <>
            <div className="mb-2 text-xs font-medium uppercase text-foreground/60">
              Usuário
            </div>
            <div className="grid gap-2">
              <LinkItem
                to="/app/user/plan"
                icon={<Calendar className="h-4 w-4" />}
              >
                Planner
              </LinkItem>
              <LinkItem
                to="/app/user/history"
                icon={<History className="h-4 w-4" />}
              >
                Histórico
              </LinkItem>
              <LinkItem
                to="/app/user/log"
                icon={<Camera className="h-4 w-4" />}
              >
                Registrar refeição
              </LinkItem>
            </div>
          </>
        ) : (
          <>
            <div className="mb-2 text-xs font-medium uppercase text-foreground/60">
              Restaurante
            </div>
            <div className="grid gap-2">
              <LinkItem
                to="/app/restaurant/dashboard"
                icon={<Utensils className="h-4 w-4" />}
              >
                Dashboard
              </LinkItem>
              <LinkItem
                to="/app/restaurant/menu"
                icon={<LayoutGrid className="h-4 w-4" />}
              >
                Cardápio
              </LinkItem>
              <LinkItem
                to="/app/restaurant/adherence"
                icon={<BarChart2 className="h-4 w-4" />}
              >
                Adesão
              </LinkItem>
            </div>
          </>
        )}

        <Separator className="my-4" />
        <button
          onClick={onSignOut}
          className="flex w-full items-center gap-2 rounded-md border border-red-600/50 px-3 py-2 text-sm text-red-600 hover:bg-red-600 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          Sair
        </button>
      </div>
    </div>
  );
}

function LinkItem({
  to,
  icon,
  children,
}: {
  to: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm text-foreground/80 hover:bg-muted hover:text-foreground"
    >
      {icon}
      {children}
    </Link>
  );
}
