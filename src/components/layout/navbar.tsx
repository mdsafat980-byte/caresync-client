"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarDays,
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Stethoscope,
  User as UserIcon,
  X,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar, Badge, buttonClass } from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { cn, dashboardPath, firstName, titleForRole } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/specialists", label: "Find Specialists" },
  { href: "/clinics", label: "Clinics & Departments" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/ai-assistant", label: "AI Health Assistant" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));

  const handleLogout = () => {
    setMenuOpen(false);
    setMobileOpen(false);
    logout();
    router.push("/");
  };

  const dashboardHref = dashboardPath(user?.role);
  const roleQueue =
    user?.role === "operator"
      ? { href: "/dashboard/operator", label: "Schedule Queue", icon: CalendarDays }
      : user?.role === "admin"
        ? { href: "/dashboard/admin", label: "Verification Queue", icon: ClipboardList }
        : { href: "/dashboard/patient", label: "My Appointments", icon: CalendarDays };

  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-background/85 backdrop-blur-xl">
      <div className="container-page flex h-17 items-center justify-between gap-3">
        <Logo />

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Main navigation">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "relative rounded-full px-3.5 py-2 text-[13.5px] font-semibold transition-colors",
                isActive(link.href)
                  ? "text-primary dark:text-accent"
                  : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
              )}
            >
              {link.label}
              {isActive(link.href) ? (
                <span className="absolute inset-x-3 -bottom-[2px] h-0.5 rounded-full bg-primary" aria-hidden="true" />
              ) : null}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle className="hidden sm:inline-flex" />

          {!user ? (
            <div className="hidden items-center gap-1.5 sm:flex">
              <Link href="/login" className={buttonClass("ghost", "sm")}>
                Login
              </Link>
              <Link href="/register" className={buttonClass("primary", "sm", "px-4")}>
                Register
              </Link>
            </div>
          ) : (
            <div className="relative hidden sm:block" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className="flex cursor-pointer items-center gap-2 rounded-full border border-border bg-card py-1 pl-1 pr-2.5 transition-colors hover:border-primary/40"
              >
                <Avatar src={user.image} name={user.name} size="sm" className="ring-0" />
                <span className="hidden max-w-[112px] text-left leading-tight xl:block">
                  <span className="block truncate text-xs font-bold text-foreground">{user.name}</span>
                  <span className="block text-[10px] font-medium text-muted-foreground">{titleForRole(user.role)}</span>
                </span>
                <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", menuOpen && "rotate-180")} aria-hidden="true" />
              </button>

              {menuOpen ? (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-68 overflow-hidden rounded-2xl border border-border bg-card p-2 shadow-2xl shadow-slate-900/10"
                >
                  <div className="mb-1 flex items-center gap-3 rounded-xl bg-muted/60 px-3 py-2.5">
                    <Avatar src={user.image} name={user.name} size="md" className="ring-0" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-foreground">{user.name}</p>
                      <p className="truncate text-[11px] text-muted-foreground">{user.email}</p>
                      <Badge tone="teal" className="mt-1">
                        {user.role === "admin" ? <ShieldCheck className="h-3 w-3" /> : user.role === "operator" ? <Stethoscope className="h-3 w-3" /> : <UserIcon className="h-3 w-3" />}
                        {titleForRole(user.role)}
                      </Badge>
                    </div>
                  </div>

                  <Link role="menuitem" href={dashboardHref} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted">
                    <LayoutDashboard className="h-4 w-4 text-primary" aria-hidden="true" /> Dashboard
                  </Link>
                  <Link role="menuitem" href={roleQueue.href} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted">
                    <roleQueue.icon className="h-4 w-4 text-primary" aria-hidden="true" /> {roleQueue.label}
                  </Link>
                  <Link role="menuitem" href="/profile" className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted">
                    <Settings className="h-4 w-4 text-primary" aria-hidden="true" /> Profile Settings
                  </Link>
                  <div className="my-1 border-t border-border" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-danger transition-colors hover:bg-danger/10"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" /> Logout
                  </button>
                </div>
              ) : null}
            </div>
          )}

          {/* Mobile toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-foreground lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile panel */}
      {mobileOpen ? (
        <div className="border-t border-border bg-background/95 backdrop-blur-xl lg:hidden">
          <div className="container-page space-y-1 py-4">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "block rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors",
                  isActive(link.href) ? "bg-primary-soft text-primary dark:text-accent" : "text-foreground hover:bg-muted"
                )}
              >
                {link.label}
              </Link>
            ))}

            <div className="flex items-center justify-between rounded-xl border border-border bg-card px-3.5 py-2.5">
              <span className="text-sm font-semibold text-foreground">Appearance</span>
              <ThemeToggle />
            </div>

            {user ? (
              <div className="mt-3 space-y-2 border-t border-border pt-3">
                <div className="flex items-center gap-3 rounded-xl bg-muted/60 p-3">
                  <Avatar src={user.image} name={user.name} size="md" className="ring-0" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">Welcome, {firstName(user.name)}</p>
                    <Badge tone="teal" className="mt-0.5">
                      {titleForRole(user.role)}
                    </Badge>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Link href={dashboardHref} className={buttonClass("primary", "sm")}>
                    <LayoutDashboard className="h-4 w-4" /> Dashboard
                  </Link>
                  <Link href="/profile" className={buttonClass("outline", "sm")}>
                    <Settings className="h-4 w-4" /> Profile
                  </Link>
                </div>
                <button type="button" onClick={handleLogout} className={buttonClass("danger", "sm", "w-full")}>
                  <LogOut className="h-4 w-4" /> Logout
                </button>
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3">
                <Link href="/login" className={buttonClass("outline", "sm")}>
                  Login
                </Link>
                <Link href="/register" className={buttonClass("primary", "sm")}>
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
