import { ReactNode, useEffect, useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { Home, Users, Bell, User, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";

const tabs = [
  { to: "/", icon: Home, label: "Home" },
  { to: "/friends", icon: Users, label: "Friends" },
  { to: "/ai", icon: Sparkles, label: "Trends" },
  { to: "/notifications", icon: Bell, label: "Notifications" },
  { to: "/profile", icon: User, label: "Profile" },
] as const;

export function MobileShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const [friendsDot, setFriendsDot] = useState(false);
  const [notifDot, setNotifDot] = useState(false);

  const refresh = async () => {
    if (!user) return;
    const seenAt = localStorage.getItem(`friends_seen_at_${user.id}`) ?? "1970-01-01T00:00:00Z";
    const [{ count: pending }, { count: unreadMsg }, { count: unreadNotif }] = await Promise.all([
      supabase.from("friendships").select("id", { count: "exact", head: true })
        .eq("addressee_id", user.id).eq("status", "pending").gt("created_at", seenAt),
      supabase.from("messages").select("id", { count: "exact", head: true })
        .eq("recipient_id", user.id).eq("read", false),
      supabase.from("notifications").select("id", { count: "exact", head: true })
        .eq("user_id", user.id).eq("read", false),
    ]);
    setFriendsDot((pending ?? 0) + (unreadMsg ?? 0) > 0);
    setNotifDot((unreadNotif ?? 0) > 0);
  };

  useEffect(() => {
    if (!user) return;
    refresh();
    const onRefresh = () => refresh();
    window.addEventListener("shell-refresh", onRefresh);
    const ch = supabase
      .channel(`shell-${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "messages", filter: `recipient_id=eq.${user.id}` }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "friendships", filter: `addressee_id=eq.${user.id}` }, refresh)
      .subscribe();
    return () => { supabase.removeChannel(ch); window.removeEventListener("shell-refresh", onRefresh); };
  }, [user?.id, pathname]);

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col bg-background">
      <main className="flex-1 pb-24">{children}</main>
      <nav className="fixed bottom-0 left-1/2 z-40 w-full max-w-md -translate-x-1/2 safe-bottom">
        <div className="m-3 rounded-3xl border border-border bg-card/90 px-2 py-2 shadow-card backdrop-blur-xl">
          <div className="grid grid-cols-5">
            {tabs.map(({ to, icon: Icon, label }) => {
              const active = pathname === to || (to !== "/" && pathname.startsWith(to));
              const dot = (to === "/friends" && friendsDot) || (to === "/notifications" && notifDot);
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
                    "relative flex h-9 w-9 items-center justify-center rounded-2xl transition",
                    active && "bg-gradient-primary text-primary-foreground shadow-glow"
                  )}>
                    <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 2} />
                    {dot && (
                      <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-destructive ring-2 ring-card" />
                    )}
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
