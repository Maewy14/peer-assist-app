import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Protected } from "@/components/Protected";
import { MobileShell } from "@/components/MobileShell";
import { AppHeader } from "@/components/AppHeader";
import { CATEGORIES } from "@/lib/categories";
import { fetchFeed, PostCard, FeedPost } from "@/components/PostCard";
import { CreatePostButton } from "@/components/CreatePostButton";
import { useAuth } from "@/lib/auth-context";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/")({ component: Index });

function Index() {
  return (
    <Protected>
      <MobileShell><Home /></MobileShell>
    </Protected>
  );
}

function Home() {
  const { user } = useAuth();
  const [filter, setFilter] = useState<string | "all">("all");
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    try { setPosts(await fetchFeed(user.id, filter === "all" ? undefined : filter)); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [user?.id, filter]);

  return (
    <>
      <AppHeader title="Peer Assists" subtitle="What's on campus today?" />
      <div className="sticky top-[88px] z-20 bg-background/80 px-5 py-2 backdrop-blur-xl">
        <div className="flex gap-2 overflow-x-auto pb-1">
          <Pill active={filter === "all"} onClick={() => setFilter("all")}>✨ All</Pill>
          {CATEGORIES.map(c => (
            <Pill key={c.id} active={filter === c.id} onClick={() => setFilter(c.id)} color={c.color}>
              {c.emoji} {c.label}
            </Pill>
          ))}
        </div>
      </div>
      <div className="space-y-3 px-4 py-4">
        {loading ? (
          <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : posts.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            No posts yet — be the first to share! 💜
          </div>
        ) : posts.map(p => <PostCard key={p.id} post={p} onChange={load} />)}
      </div>
      <CreatePostButton onCreated={load} />
    </>
  );
}

function Pill({ active, onClick, color, children }: { active: boolean; onClick: () => void; color?: string; children: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${active ? "border-transparent text-white shadow-soft" : "border-border bg-card text-muted-foreground"}`}
      style={active ? { background: color ?? "var(--gradient-primary)" } : {}}>
      {children}
    </button>
  );
}
