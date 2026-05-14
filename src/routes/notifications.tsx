import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Protected } from "@/components/Protected";
import { MobileShell } from "@/components/MobileShell";
import { AppHeader } from "@/components/AppHeader";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Heart, MessageCircle, Loader2, BellOff } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export const Route = createFileRoute("/notifications")({ component: NotifPage });

function NotifPage() {
  return <Protected><MobileShell><Notifications /></MobileShell></Protected>;
}

type Notif = {
  id: string; type: string; post_id: string | null; comment_id: string | null; read: boolean; created_at: string;
  anonymous: boolean;
  actor: { username: string; display_name: string | null; avatar_url: string | null } | null;
};

function Notifications() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [items, setItems] = useState<Notif[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      if (!user) return;
      const { data } = await supabase.from("notifications")
        .select("id,type,post_id,comment_id,read,created_at,actor_id")
        .eq("user_id", user.id).order("created_at", { ascending: false }).limit(100);
      const rows = data ?? [];
      const commentIds = rows.map((n: any) => n.comment_id).filter(Boolean) as string[];
      const { data: cmts } = commentIds.length
        ? await supabase.from("comments").select("id,is_anonymous").in("id", commentIds)
        : { data: [] as any[] };
      const cmap = new Map((cmts ?? []).map((c: any) => [c.id, c.is_anonymous]));
      // determine which actors we actually need profiles for (non-anonymous only)
      const actorIds = Array.from(new Set(rows.filter((n: any) => {
        if (n.type === "like") return false; // likes always anonymous
        if (n.type === "comment") return !cmap.get(n.comment_id);
        return true;
      }).map((n: any) => n.actor_id).filter(Boolean) as string[]));
      const { data: profs } = actorIds.length
        ? await supabase.from("profiles").select("id,username,display_name,avatar_url").in("id", actorIds)
        : { data: [] as any[] };
      const pmap = new Map((profs ?? []).map((p: any) => [p.id, p]));
      setItems(rows.map((n: any) => {
        const anonymous = n.type === "like" || (n.type === "comment" && !!cmap.get(n.comment_id));
        return { ...n, anonymous, actor: anonymous ? null : (pmap.get(n.actor_id) ?? null) };
      }));
      setLoading(false);
      await supabase.from("notifications").update({ read: true }).eq("user_id", user.id).eq("read", false);
    })();
  }, [user?.id]);

  const open = async (n: Notif) => {
    if (n.post_id) nav({ to: "/posts/$postId", params: { postId: n.post_id } });
  };

  return (
    <>
      <AppHeader title="Notifications" subtitle="Activity on your posts" />
      <div className="space-y-2 px-4 py-3">
        {loading ? <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        : items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            <BellOff className="h-8 w-8" />You're all caught up 🎉
          </div>
        ) : items.map(n => {
          const Icon = n.type === "like" ? Heart : MessageCircle;
          const tone = n.type === "like" ? "text-primary" : "text-[var(--color-cat-academic)]";
          const name = n.anonymous ? "An anonymous" : (n.actor?.display_name || n.actor?.username || "Someone");
          const verb = n.type === "like" ? (n.anonymous ? "has liked your post" : "liked your post") : (n.anonymous ? "has commented in your post" : "commented on your post");
          const initial = n.anonymous ? "?" : name.charAt(0).toUpperCase();
          return (
            <button key={n.id} onClick={() => open(n)}
              className={`flex w-full items-center gap-3 rounded-2xl border border-border p-3 text-left shadow-soft transition hover:shadow-card ${n.read ? "bg-card" : "bg-accent"}`}>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-primary text-sm font-semibold text-primary-foreground">
                {!n.anonymous && n.actor?.avatar_url ? <img src={n.actor.avatar_url} className="h-full w-full rounded-full object-cover" /> : initial}
              </div>
              <div className="flex-1 leading-tight">
                <p className="text-sm"><span className="font-semibold">{name}</span> <span className="text-muted-foreground">{verb}</span></p>
                <p className="text-[11px] text-muted-foreground">{formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}</p>
              </div>
              <Icon className={`h-5 w-5 ${tone}`} />
            </button>
          );
        })}
      </div>
    </>
  );
}
