import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Protected } from "@/components/Protected";
import { MobileShell } from "@/components/MobileShell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ChevronLeft, Send, Loader2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/chats/$friendId")({ component: Page });

function Page() {
  return <Protected><MobileShell><Chat /></MobileShell></Protected>;
}

type Msg = { id: string; sender_id: string; recipient_id: string; content: string; created_at: string };
type Profile = { id: string; username: string; display_name: string | null; avatar_url: string | null };

function Chat() {
  const { friendId } = Route.useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [friend, setFriend] = useState<Profile | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [{ data: prof }, { data: fs }] = await Promise.all([
        supabase.from("profiles").select("id,username,display_name,avatar_url").eq("id", friendId).maybeSingle(),
        supabase.from("friendships").select("id,status").eq("status", "accepted")
          .or(`and(requester_id.eq.${user.id},addressee_id.eq.${friendId}),and(requester_id.eq.${friendId},addressee_id.eq.${user.id})`),
      ]);
      setFriend(prof as Profile | null);
      setAllowed(!!fs?.length);
      const { data: ms } = await supabase.from("messages")
        .select("id,sender_id,recipient_id,content,created_at")
        .or(`and(sender_id.eq.${user.id},recipient_id.eq.${friendId}),and(sender_id.eq.${friendId},recipient_id.eq.${user.id})`)
        .order("created_at", { ascending: true })
        .limit(500);
      setMsgs((ms ?? []) as Msg[]);
      setLoading(false);
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: "auto" }), 50);
      // Mark incoming messages as read
      await supabase.from("messages").update({ read: true })
        .eq("recipient_id", user.id).eq("sender_id", friendId).eq("read", false);
      window.dispatchEvent(new Event("shell-refresh"));
    })();
  }, [user?.id, friendId]);

  useEffect(() => {
    if (!user) return;
    const channel = supabase.channel(`chat-${user.id}-${friendId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, async payload => {
        const m = payload.new as Msg;
        if ((m.sender_id === user.id && m.recipient_id === friendId) || (m.sender_id === friendId && m.recipient_id === user.id)) {
          setMsgs(prev => prev.some(x => x.id === m.id) ? prev : [...prev, m]);
          setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 30);
          if (m.sender_id === friendId && m.recipient_id === user.id) {
            await supabase.from("messages").update({ read: true }).eq("id", m.id);
            window.dispatchEvent(new Event("shell-refresh"));
          }
        }
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user?.id, friendId]);

  const send = async () => {
    if (!user || !text.trim()) return;
    setSending(true);
    const content = text.trim().slice(0, 2000);
    setText("");
    const { error } = await supabase.from("messages").insert({ sender_id: user.id, recipient_id: friendId, content });
    setSending(false);
    if (error) { toast.error(error.message); setText(content); }
  };

  return (
    <div className="flex h-screen flex-col">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-background/90 px-3 py-3 backdrop-blur-xl">
        <button onClick={() => nav({ to: "/friends" })} className="rounded-full p-1 hover:bg-muted"><ChevronLeft className="h-5 w-5" /></button>
        <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-gradient-primary text-sm font-bold text-primary-foreground">
          {friend?.avatar_url ? <img src={friend.avatar_url} alt="" className="h-full w-full object-cover" /> : (friend?.display_name || friend?.username || "?").charAt(0).toUpperCase()}
        </div>
        <div className="flex-1 leading-tight">
          <p className="text-sm font-semibold">{friend?.display_name || friend?.username || "..."}</p>
          <p className="text-[11px] text-muted-foreground">@{friend?.username}</p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-3 py-3">
        {loading ? (
          <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : !allowed ? (
          <div className="rounded-3xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            You can only chat with accepted friends. Send a friend request first.
          </div>
        ) : msgs.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Say hi 👋
          </div>
        ) : (
          <div className="space-y-2">
            {msgs.map(m => {
              const mine = m.sender_id === user?.id;
              return (
                <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[75%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm shadow-soft ${
                    mine ? "rounded-br-sm bg-gradient-primary text-primary-foreground" : "rounded-bl-sm bg-card border border-border"
                  }`}>
                    {m.content}
                    <p className={`mt-0.5 text-[10px] ${mine ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                      {new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </div>
              );
            })}
            <div ref={endRef} />
          </div>
        )}
      </div>

      {allowed && (
        <div className="sticky bottom-0 flex gap-2 border-t border-border bg-background/95 px-3 py-3 backdrop-blur-xl">
          <Input value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === "Enter" && !e.shiftKey && send()}
            placeholder="Type a message…" maxLength={2000} className="rounded-2xl" />
          <Button onClick={send} disabled={sending || !text.trim()} className="rounded-2xl bg-gradient-primary text-primary-foreground">
            <Send className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
