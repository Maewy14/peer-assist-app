import { ReactNode } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { Home, Bell, Sparkles, User, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

const tabs = [
  { to: "/", icon: Home, label: "Home" },
  { to: "/notifications", icon: Bell, label: "Alerts" },
  { to: "/ai", icon: Sparkles, label: "Trends" },
  { to: "/profile", icon: User, label: "Profile" },
  { to: "/settings", icon: Settings, label: "Settings" },
] as const;

export function MobileShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col bg-background">
      <main className="flex-1 pb-24">{children}</main>
      <nav className="fixed bottom-0 left-1/2 z-40 w-full max-w-md -translate-x-1/2 safe-bottom">
        <div className="m-3 rounded-3xl border border-border bg-card/90 px-2 py-2 shadow-card backdrop-blur-xl">
          <div className="grid grid-cols-5">
            {tabs.map(({ to, icon: Icon, label }) => {
              const active = pathname === to || (to !== "/" && pathname.startsWith(to));
              return (
                <Link
                  key={to}
                  to={to}
                  className={cn(
                    "flex flex-col items-center gap-0.5 rounded-2xl py-2 text-[10px] font-medium transition",
                    active ? "text-primary" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <div className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-2xl transition",
                    active && "bg-gradient-primary text-primary-foreground shadow-glow"
                  )}>
                    <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 2} />
                  </div>
                  <span>{label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>
    </div>
  );
}
