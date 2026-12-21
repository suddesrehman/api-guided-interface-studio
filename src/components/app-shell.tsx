import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  AlarmClock,
  BarChart3,
  Bell,
  Dumbbell,
  FileDown,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Search,
  Settings,
  Target,
  TrendingUp,
  User as UserIcon,
  Users,
  Utensils,
} from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";

import { Logo } from "@/components/logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/hooks/use-auth";
import { api, assetUrl } from "@/lib/api";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

const MAIN = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/workouts", label: "Workouts", icon: Dumbbell },
  { to: "/nutrition", label: "Nutrition", icon: Utensils },
  { to: "/progress", label: "Progress", icon: TrendingUp },
  { to: "/goals", label: "Goals", icon: Target },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
] as const;
const MORE = [
  { to: "/reminders", label: "Reminders", icon: AlarmClock },
  { to: "/reports", label: "Reports", icon: FileDown },
  { to: "/community", label: "Community", icon: Users },
  { to: "/notifications", label: "Notifications", icon: Bell },
  { to: "/support", label: "Support", icon: LifeBuoy },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const item =
    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[status=active]:bg-sidebar-primary data-[status=active]:text-sidebar-primary-foreground";
  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {MAIN.map((n) => (
        <Link key={n.to} to={n.to} className={item} {...(onNavigate ? { onClick: onNavigate } : {})}>
          <n.icon className="size-4 shrink-0" aria-hidden="true" />
          {n.label}
        </Link>
      ))}
      <p className="mt-5 px-3 pb-1 text-[11px] font-semibold uppercase tracking-widest text-sidebar-foreground/45">More</p>
      {MORE.map((n) => (
        <Link key={n.to} to={n.to} className={item} {...(onNavigate ? { onClick: onNavigate } : {})}>
          <n.icon className="size-4 shrink-0" aria-hidden="true" />
          {n.label}
        </Link>
      ))}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [q, setQ] = useState("");
  const unread = useQuery({
    queryKey: ["notifications", "unread"],
    queryFn: () => api<{ unreadCount: number }>("/api/notifications/unread-count"),
    refetchInterval: 60_000,
  });
  const count = unread.data?.unreadCount ?? 0;

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    if (q.trim()) void navigate({ to: "/search", search: { q: q.trim() } });
  };
  const signOut = () => {
    logout();
    void navigate({ to: "/login" });
  };

  return (
    <div className="min-h-dvh bg-background lg:pl-64">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">
        Skip to content
      </a>
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col gap-6 overflow-y-auto bg-sidebar p-4 text-sidebar-foreground lg:flex">
        <Link to="/dashboard" className="px-2 pt-2">
          <Logo />
        </Link>
        <NavList />
      </aside>

      <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-background/85 px-3 backdrop-blur-md sm:px-6">
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 border-sidebar-border bg-sidebar p-4 text-sidebar-foreground">
            <SheetHeader className="p-2 text-left">
              <SheetTitle className="text-sidebar-foreground">
                <Logo />
              </SheetTitle>
              <SheetDescription className="sr-only">Site navigation</SheetDescription>
            </SheetHeader>
            <div className="mt-4 overflow-y-auto">
              <NavList onNavigate={() => setMenuOpen(false)} />
            </div>
          </SheetContent>
        </Sheet>

        <form onSubmit={onSearch} role="search" className="relative min-w-0 flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search workouts, meals, people"
            aria-label="Search"
            className="h-10 rounded-full bg-card pl-9"
          />
        </form>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          <Button asChild variant="ghost" size="icon" className="relative">
            <Link to="/notifications" aria-label={count ? `Notifications, ${count} unread` : "Notifications"}>
              <Bell />
              {count > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold leading-5 text-primary-foreground">
                  {count > 99 ? "99+" : count}
                </span>
              ) : null}
            </Link>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="rounded-full focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring" aria-label="Account menu">
                <Avatar className="size-9">
                  <AvatarImage src={assetUrl(user?.profilePicture)} alt="" />
                  <AvatarFallback>{initials(user?.name)}</AvatarFallback>
                </Avatar>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="truncate">
                {user?.name}
                <span className="block truncate text-xs font-normal text-muted-foreground">@{user?.username}</span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/profile">
                  <UserIcon /> Profile
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/settings">
                  <Settings /> Settings
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={signOut}>
                <LogOut /> Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-6xl px-3 pb-24 pt-6 sm:px-6 lg:pb-10">
        {children}
      </main>

      <nav aria-label="Quick" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-background/95 backdrop-blur-md lg:hidden">
        {MAIN.slice(0, 5).map((n) => (
          <Link
            key={n.to}
            to={n.to}
            className={cn(
              "flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-muted-foreground",
              "data-[status=active]:text-foreground [&[data-status=active]_span]:bg-primary [&[data-status=active]_span]:text-primary-foreground",
            )}
          >
            <span className="grid h-7 w-12 place-items-center rounded-full">
              <n.icon className="size-4" aria-hidden="true" />
            </span>
            {n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
