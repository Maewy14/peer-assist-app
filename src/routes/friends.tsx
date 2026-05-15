import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Protected } from "@/components/Protected";
import { MobileShell } from "@/components/MobileShell";
import { AppHeader } from "@/components/AppHeader";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, Search, UserPlus, Check, X, MessageCircle, Users } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/friends")({ component: Page });

function Page() {
  return <Protected><MobileShell><Friends /></MobileShell></Protected>;
}

type Profile = { id: string; username: string; display_name: string | null; avatar_url: string | null };
type Friendship = { id: string; requester_id: string; addressee_id: string; status: string; other?: Profile };

function Friends() {
  const { user } = useAuth();
  const [tab, setTab] = useState<"friends" | "requests" | "find">("friends");
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Profile[]>([]);
  const [searching, setSearching] = useState(false);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase.from("friendships")
      .select("id,requester_id,addressee_id,status")
      .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);
    const list = (data ?? []) as Friendship[];
    const otherIds = list.map(f => f.requester_id === user.id ? f.addressee_id : f.requester_id);
    if (otherIds.length) {
      const { data: profs } = await supabase.from("profiles").select("id,username,display_name,avatar_url").in("id", otherIds);
      const map = new Map((profs ?? []).map(p => [p.id, p as Profile]));
      list.forEach(f => { f.other = map.get(f.requester_id === user.id ? f.addressee_id : f.requester_id); });
    }
    setFriendships(list);
    setLoading(false);
  };
  useEffect(() => {
    load();
    if (user) {
      localStorage.setItem(`friends_seen_at_${user.id}`, new Date().toISOString());
      window.dispatchEvent(new Event("shell-refresh"));
    }
  }, [user?.id]);

  const search = async () => {
    if (!user || !q.trim()) { setResults([]); return; }
    setSearching(true);
    const { data } = await supabase.from("profiles")
      .select("id,username,display_name,avatar_url")
      .or(`username.ilike.%${q.trim()}%,display_name.ilike.%${q.trim()}%`)
      .neq("id", user.id)
      .limit(20);
    setResults((data ?? []) as Profile[]);
    setSearching(false);
  };

  const sendRequest = async (id: string) => {
    if (!user) return;
    const { error } = await supabase.from("friendships").insert({ requester_id: user.id, addressee_id: id });
    if (error) {
      if (error.code === "23505") return toast.error("Request already exists");
      return toast.error(error.message);
    }
    toast.success("Friend request sent ✨");
    load();
  };

  const accept = async (f: Friendship) => {
    const { error } = await supabase.from("friendships").update({ status: "accepted", updated_at: new Date().toISOString() }).eq("id", f.id);
    if (error) return toast.error(error.message);
    toast.success("You're now friends 🎉");
    load();
  };
  const decline = async (f: Friendship) => {
    const { error } = await supabase.from("friendships").delete().eq("id", f.id);
    if (error) return toast.error(error.message);
    toast.success("Request removed");
    load();
  };

  const accepted = friendships.filter(f => f.status === "accepted");
  const incoming = friendships.filter(f => f.status === "pending" && f.addressee_id === user?.id);
  const outgoing = friendships.filter(f => f.status === "pending" && f.requester_id === user?.id);
  const knownIds = new Set(friendships.map(f => f.requester_id === user?.id ? f.addressee_id : f.requester_id));

  return (
    <>
      <AppHeader title="Friends" subtitle="Connect & chat with peers" />
      <div className="px-4 py-3">
        <div className="flex rounded-2xl bg-muted p-1">
          <TabBtn active={tab === "friends"} onClick={() => setTab("friends")}>Friends ({accepted.length})</TabBtn>
          <TabBtn active={tab === "requests"} onClick={() => setTab("requests")}>Requests ({incoming.length})</TabBtn>
          <TabBtn active={tab === "find"} onClick={() => setTab("find")}>Find</TabBtn>
        </div>

        <div className="mt-4 space-y-3">
          {loading ? (
            <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
          ) : tab === "friends" ? (
            accepted.length === 0 ? (
              <Empty icon={<Users className="h-7 w-7" />} text="No friends yet — find some peers in the Find tab!" />
            ) : accepted.map(f => f.other && (
              <div key={f.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-soft">
                <Avatar p={f.other} />
                <div className="flex-1">
                  <p className="text-sm font-semibold">{f.other.display_name || f.other.username}</p>
                  <p className="text-xs text-muted-foreground">@{f.other.username}</p>
                </div>
                <Link to="/chats/$friendId" params={{ friendId: f.other.id }}
                  className="flex items-center gap-1 rounded-full bg-gradient-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">
                  <MessageCircle className="h-3.5 w-3.5" /> Chat
                </Link>
              </div>
            ))
          ) : tab === "requests" ? (
            incoming.length === 0 && outgoing.length === 0 ? (
              <Empty icon={<UserPlus className="h-7 w-7" />} text="No pending requests" />
            ) : (
              <>
                {incoming.length > 0 && <p className="text-xs font-semibold uppercase text-muted-foreground">Incoming</p>}
                {incoming.map(f => f.other && (
                  <div key={f.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-soft">
                    <Avatar p={f.other} />
                    <div className="flex-1">
                      <p className="text-sm font-semibold">{f.other.display_name || f.other.username}</p>
                      <p className="text-xs text-muted-foreground">@{f.other.username}</p>
                    </div>
                    <Button size="icon" onClick={() => accept(f)} className="h-8 w-8 rounded-full bg-green-500 hover:bg-green-600"><Check className="h-4 w-4" /></Button>
                    <Button size="icon" variant="outline" onClick={() => decline(f)} className="h-8 w-8 rounded-full"><X className="h-4 w-4" /></Button>
                  </div>
                ))}
                {outgoing.length > 0 && <p className="mt-2 text-xs font-semibold uppercase text-muted-foreground">Sent</p>}
                {outgoing.map(f => f.other && (
                  <div key={f.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-soft">
                    <Avatar p={f.other} />
                    <div className="flex-1">
                      <p className="text-sm font-semibold">{f.other.display_name || f.other.username}</p>
                      <p className="text-xs text-muted-foreground">@{f.other.username} · waiting…</p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => decline(f)} className="rounded-full">Cancel</Button>
                  </div>
                ))}
              </>
            )
          ) : (
            <>
              <div className="flex gap-2">
                <Input placeholder="Search by username…" value={q} onChange={e => setQ(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && search()} className="rounded-2xl" />
                <Button onClick={search} disabled={searching} className="rounded-2xl bg-gradient-primary text-primary-foreground">
                  {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                </Button>
              </div>
              {results.length === 0 ? (
                <Empty icon={<Search className="h-7 w-7" />} text="Type a username to find your peers" />
              ) : results.map(p => (
                <div key={p.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-soft">
                  <Avatar p={p} />
                  <div className="flex-1">
                    <p className="text-sm font-semibold">{p.display_name || p.username}</p>
                    <p className="text-xs text-muted-foreground">@{p.username}</p>
                  </div>
                  {knownIds.has(p.id) ? (
                    <span className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">Added</span>
                  ) : (
                    <Button size="sm" onClick={() => sendRequest(p.id)} className="rounded-full bg-gradient-primary text-primary-foreground">
                      <UserPlus className="mr-1 h-3.5 w-3.5" /> Add
                    </Button>
                  )}
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </>
  );
}

function TabBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={`flex-1 rounded-xl px-2 py-2 text-xs font-medium transition ${active ? "bg-card text-foreground shadow-soft" : "text-muted-foreground"}`}>
      {children}
    </button>
  );
}

function Avatar({ p }: { p: Profile }) {
  return (
    <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-gradient-primary text-sm font-bold text-primary-foreground">
      {p.avatar_url ? <img src={p.avatar_url} alt="" className="h-full w-full object-cover" /> : (p.display_name || p.username).charAt(0).toUpperCase()}
    </div>
  );
}

function Empty({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="rounded-3xl border border-dashed border-border p-8 text-center">
      <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">{icon}</div>
      <p className="text-sm text-muted-foreground">{text}</p>
    </div>
  );
}
