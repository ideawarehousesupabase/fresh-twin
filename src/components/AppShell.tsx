import { useEffect, useState } from "react";
import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Building2,
  Thermometer,
  Package,
  Sparkles,
  AlertTriangle,
  ArrowRightLeft,
  ShieldCheck,
  FileBarChart,
  Settings as SettingsIcon,
  Upload,
  Loader2,
  CloudOff,
  LogOut,
  Search,
  Bell,
  BellOff,
  Sun,
  Moon,
  Snowflake,
  Menu,
} from "lucide-react";
import { getSession, logout, type SessionUser } from "@/lib/auth";
import { initTwin, stopTwin } from "@/lib/twin/store";
import { useTwin, timeAgo } from "@/lib/twin/view";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const nav = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/sites", label: "Sites", icon: Building2 },
  { to: "/assets", label: "Assets", icon: Thermometer },
  { to: "/inventory", label: "Inventory", icon: Package },
  { to: "/shelf-life", label: "Shelf-Life Intelligence", icon: Sparkles },
  { to: "/risk", label: "Risk Center", icon: AlertTriangle },
  { to: "/fefo", label: "FEFO Recommendations", icon: ArrowRightLeft },
  { to: "/compliance", label: "Compliance Center", icon: ShieldCheck },
  { to: "/reports", label: "Reports", icon: FileBarChart },
  { to: "/import", label: "Data Import", icon: Upload },
  { to: "/settings", label: "Settings", icon: SettingsIcon },
] as const;

export function AppShell() {
  const navigate = useNavigate();
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    const s = getSession();
    if (!s) {
      navigate({ to: "/login" });
      return;
    }
    initTwin(s);
    setUser(s);
    if (localStorage.getItem("freshtwin_theme") === "dark")
      document.documentElement.classList.add("dark");
  }, [navigate]);

  if (!user) return null;
  return <Shell user={user} />;
}

function NavLinks({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <>
      {nav.map((item) => {
        const active =
          pathname === item.to || (item.to !== "/dashboard" && pathname.startsWith(item.to));
        const Icon = item.icon;
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
              active
                ? "bg-sidebar-accent text-sidebar-primary font-medium"
                : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
            )}
          >
            <Icon className="h-4 w-4" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </>
  );
}

function Brand() {
  return (
    <div className="px-6 py-5 flex items-center gap-2 border-b border-sidebar-border">
      <div className="h-9 w-9 rounded-lg gradient-brand flex items-center justify-center">
        <Snowflake className="h-5 w-5 text-white" />
      </div>
      <div>
        <div className="font-display text-lg font-semibold leading-none">FreshTwin</div>
        <div className="text-[10px] uppercase tracking-wider text-sidebar-foreground/60 mt-1">
          Cold-Chain Intelligence
        </div>
      </div>
    </div>
  );
}

function Shell({ user }: { user: SessionUser }) {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const twin = useTwin();
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("freshtwin_theme", next ? "dark" : "light");
  };

  const handleLogout = () => {
    stopTwin();
    logout();
    navigate({ to: "/login" });
  };

  const current = nav.find((n) => pathname.startsWith(n.to));
  const notify = twin.state.prefs.notifications;
  const alerts = twin.alerts;
  const go = (fn: () => void) => {
    setSearchOpen(false);
    fn();
  };

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border sticky top-0 h-screen">
        <Brand />
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          <NavLinks pathname={pathname} />
        </nav>
        <div className="border-t border-sidebar-border p-3">
          <div className="flex items-center gap-3 px-2 py-2">
            <div className="h-9 w-9 rounded-full bg-sidebar-accent flex items-center justify-center text-sm font-semibold">
              {user.fullName.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium truncate">{user.fullName}</div>
              <div className="text-xs text-sidebar-foreground/60 truncate">{user.company}</div>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 rounded-md hover:bg-sidebar-accent text-sidebar-foreground/70 hover:text-sidebar-foreground"
              aria-label="Log out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="w-64 p-0 bg-sidebar text-sidebar-foreground border-sidebar-border"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Navigation</SheetTitle>
          </SheetHeader>
          <Brand />
          <nav className="px-3 py-4 space-y-0.5">
            <NavLinks pathname={pathname} onNavigate={() => setMobileOpen(false)} />
          </nav>
        </SheetContent>
      </Sheet>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-border bg-card/60 backdrop-blur flex items-center px-4 md:px-6 gap-2 md:gap-4 sticky top-0 z-20">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </Button>
          <div className="hidden md:block">
            <h2 className="font-display text-lg font-semibold leading-tight">
              {current?.label ?? "FreshTwin"}
            </h2>
            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
              Live · recalculated{" "}
              {new Date(twin.now).toLocaleTimeString("en-GB", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </div>
          </div>
          <button
            onClick={() => setSearchOpen(true)}
            className="flex-1 max-w-md ml-auto flex items-center gap-2 h-9 rounded-md border border-input bg-background px-3 text-sm text-muted-foreground hover:bg-muted/50"
          >
            <Search className="h-4 w-4" />
            <span className="truncate">Search products, sites, assets...</span>
            <kbd className="ml-auto hidden sm:inline rounded border border-border bg-muted px-1.5 text-[10px] font-medium">
              Ctrl K
            </kbd>
          </button>
          <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle theme">
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="relative" aria-label="Alerts">
                {notify ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
                {notify && alerts.length > 0 && (
                  <span className="absolute top-1 right-1 min-w-4 h-4 px-1 rounded-full bg-destructive text-[10px] leading-4 text-white font-semibold">
                    {alerts.length}
                  </span>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-96 max-h-[70vh] overflow-y-auto">
              <DropdownMenuLabel className="flex items-center justify-between">
                <span>Alerts</span>
                <span className="text-xs font-normal text-muted-foreground">
                  {alerts.length} open
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {!notify && (
                <div className="px-2 py-3 text-xs text-muted-foreground">
                  Notifications are off. Turn them on in Settings.
                </div>
              )}
              {notify && alerts.length === 0 && (
                <div className="px-2 py-3 text-sm text-muted-foreground">
                  All clear. Nothing needs attention.
                </div>
              )}
              {notify &&
                alerts.slice(0, 12).map((a) => (
                  <DropdownMenuItem
                    key={a.id}
                    className="cursor-pointer items-start gap-3 py-2"
                    onClick={() => navigate({ to: a.to, search: a.search })}
                  >
                    <span
                      className={cn(
                        "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                        a.severity === "high" ? "bg-destructive" : "bg-warning",
                      )}
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-medium">{a.title}</div>
                      <div className="text-xs text-muted-foreground line-clamp-2">{a.detail}</div>
                    </div>
                  </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full h-9 w-9 p-0">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-primary text-primary-foreground text-sm font-semibold">
                    {user.fullName.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{user.fullName}</p>
                  <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <div className="px-2 py-1.5 text-xs text-muted-foreground">
                <span className="inline-block rounded bg-accent px-1.5 py-0.5 text-[10px] font-medium text-accent-foreground">
                  {user.role}
                </span>
                <span className="ml-2">{user.company}</span>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => navigate({ to: "/settings" })}
                className="cursor-pointer"
              >
                <SettingsIcon className="mr-2 h-4 w-4" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={handleLogout}
                className="text-destructive focus:text-destructive cursor-pointer"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        <CommandDialog open={searchOpen} onOpenChange={setSearchOpen}>
          <CommandInput placeholder="Search products, sites, assets..." />
          <CommandList>
            <CommandEmpty>No results found.</CommandEmpty>
            <CommandGroup heading="Products">
              {twin.batches.map((b) => (
                <CommandItem
                  key={b.id}
                  value={`${b.product} ${b.id} ${b.site?.name ?? ""}`}
                  onSelect={() => go(() => navigate({ to: "/inventory", search: { id: b.id } }))}
                >
                  <Package className="mr-2 h-4 w-4" />
                  <span>{b.product}</span>
                  <span className="ml-auto text-xs text-muted-foreground">
                    {b.site?.name} · {b.p.risk}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup heading="Assets">
              {twin.assets.map((a) => (
                <CommandItem
                  key={a.id}
                  value={`${a.name} ${a.id} ${a.site?.name ?? ""}`}
                  onSelect={() => go(() => navigate({ to: "/assets", search: { id: a.id } }))}
                >
                  <Thermometer className="mr-2 h-4 w-4" />
                  <span>{a.name}</span>
                  <span className="ml-auto text-xs text-muted-foreground">
                    {a.status.currentTemp !== undefined ? `${a.status.currentTemp}°C · ` : ""}
                    {a.status.health}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup heading="Sites">
              {twin.sites.map((s) => (
                <CommandItem
                  key={s.id}
                  value={`${s.name} ${s.id} ${s.location}`}
                  onSelect={() => go(() => navigate({ to: "/sites", search: { id: s.id } }))}
                >
                  <Building2 className="mr-2 h-4 w-4" />
                  <span>{s.name}</span>
                  <span className="ml-auto text-xs text-muted-foreground">{s.location}</span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup heading="Pages">
              {nav.map((n) => (
                <CommandItem
                  key={n.to}
                  value={`page ${n.label}`}
                  onSelect={() => go(() => navigate({ to: n.to }))}
                >
                  <n.icon className="mr-2 h-4 w-4" />
                  {n.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </CommandDialog>

        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-x-hidden">
          {twin.state.error && (
            <div className="mb-6 flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">
              <CloudOff className="h-5 w-5 shrink-0 text-destructive" />
              <div>
                <div className="font-medium">Live data unavailable</div>
                <div className="text-muted-foreground">{twin.state.error}</div>
              </div>
            </div>
          )}
          {twin.state.ready ? (
            <Outlet />
          ) : (
            <div className="flex items-center justify-center gap-2 py-32 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Connecting to {twin.state.companyName}{" "}
              workspace...
            </div>
          )}
        </main>
        <footer className="px-6 pb-4 text-[11px] text-muted-foreground">
          Workspace: {twin.state.companyName} · Last activity{" "}
          {twin.state.activity[0]
            ? `${timeAgo(twin.state.activity[0].at, twin.now)}${twin.state.activity[0].by ? ` by ${twin.state.activity[0].by}` : ""}`
            : "none yet"}
        </footer>
      </div>
    </div>
  );
}
