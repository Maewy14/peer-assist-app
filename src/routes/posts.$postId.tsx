import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Protected } from "@/components/Protected";
import { MobileShell } from "@/components/MobileShell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { ChevronLeft, Heart, Loader2, Send } from "lucide-react";
import { categoryMeta } from "@/lib/categories";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";

export const Route = createFileRoute("/posts/$postId")({ component: PostPage });

function PostPage() {
  return <Protected><MobileShell><PostDetail /></MobileShell></Protected>;
}

function PostDetail() {
  const { postId } = Route.useParams();
  const { user, anonymousMode } = useAuth();
  const nav = useNavigate();
  const [post, setPost] = useState<any>(null);
  const [author, setAuthor] = useState<any>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [likes, setLikes] = useState(0);
  const [liked, setLiked] = useState(false);
  const [text, setText] = useState("");
  const [anon, setAnon] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data: p } = await supabase.from("posts").select("*").eq("id", postId).maybeSingle();
    if (!p) return;
    setPost(p);
    const { data: prof } = await supabase.from("profiles").select("username,display_name,avatar_url").eq("id", p.user_id).maybeSingle();
    setAuthor(prof);
    const { data: cs } = await supabase.from("comments").select("id,user_id,content,is_anonymous,created_at").eq("post_id", postId).order("created_at");
    const userIds = Array.from(new Set((cs ?? []).map((c: any) => c.user_id)));
    const { data: profs } = userIds.length ? await supabase.from("profiles").select("id,username,display_name,avatar_url").in("id", userIds) : { data: [] };
    const pmap = new Map((profs ?? []).map((x: any) => [x.id, x]));
    setComments((cs ?? []).map((c: any) => ({ ...c, profile: pmap.get(c.user_id) })));
    const { count } = await supabase.from("likes").select("id", { count: "exact", head: true }).eq("post_id", postId);
    setLikes(count ?? 0);
    if (user) {
      const { data: my } = await supabase.from("likes").select("id").eq("post_id", postId).eq("user_id", user.id).maybeSingle();
      setLiked(!!my);
    }
  };
  useEffect(() => { load(); }, [postId, user?.id]);

  const toggleLike = async () => {
    if (!user) return;
    if (liked) { setLiked(false); setLikes(l => l - 1); await supabase.from("likes").delete().eq("post_id", postId).eq("user_id", user.id); }
    else { setLiked(true); setLikes(l => l + 1); await supabase.from("likes").insert({ post_id: postId, user_id: user.id }); }
  };

  const submit = async () => {
    if (!user || !text.trim()) return;
    setBusy(true);
    const isAnon = anonymousMode || anon;
    const { error } = await supabase.from("comments").insert({ post_id: postId, user_id: user.id, content: text.trim(), is_anonymous: isAnon });
    setBusy(false);
    if (error) return toast.error(error.message);
    setText(""); setAnon(false); load();
  };

  if (!post) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  const cat = categoryMeta(post.category);
  const aname = post.is_anonymous ? "Anonymous" : (author?.display_name || author?.username || "Student");

  return (
    <div>
      <header className="sticky top-0 z-30 flex items-center gap-3 bg-background/80 px-3 py-3 backdrop-blur-xl">
        <button onClick={() => nav({ to: "/" })} className="rounded-full p-2 hover:bg-muted"><ChevronLeft className="h-5 w-5" /></button>
        <h2 className="font-semibold">Post</h2>
      </header>
      <div className="space-y-4 px-4 pb-32">
        <article className="rounded-3xl border border-border bg-card p-5 shadow-card">
          <div className="mb-3 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-primary text-sm font-semibold text-primary-foreground">
              {post.is_anonymous ? "?" : (author?.avatar_url ? <img src={author.avatar_url} className="h-full w-full rounded-full object-cover" /> : aname.charAt(0).toUpperCase())}
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold">{aname}</p>
              <p className="text-[11px] text-muted-foreground">{formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}</p>
            </div>
            <span className="rounded-full px-2.5 py-1 text-[11px] font-medium text-white" style={{ background: cat.color }}>{cat.emoji} {cat.label}</span>
          </div>
          {post.title && <h1 className="mb-2 text-lg font-bold">{post.title}</h1>}
          <p className="whitespace-pre-wrap text-sm leading-relaxed">{post.content}</p>
          <button onClick={toggleLike} className={`mt-4 flex items-center gap-1.5 text-sm transition ${liked ? "text-primary" : "text-muted-foreground"}`}>
            <Heart className={`h-5 w-5 ${liked ? "fill-current" : ""}`} /> {likes}
          </button>
        </article>

        <h3 className="px-1 text-sm font-semibold text-muted-foreground">{comments.length} replies</h3>
        <div className="max-h-[55vh] overflow-y-auto space-y-2 rounded-2xl bg-muted/30 p-2">
          {comments.length === 0 && (
            <p className="px-2 py-4 text-center text-xs text-muted-foreground">Be the first to reply 💬</p>
          )}
          {comments.map(c => {
            const cname = c.is_anonymous ? "Anonymous" : (c.profile?.display_name || c.profile?.username || "Student");
            return (
              <div key={c.id} className="rounded-2xl border border-border bg-card p-3 shadow-soft">
                <div className="mb-1 flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">{cname}</span>
                  <span>· {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}</span>
                </div>
                <p className="whitespace-pre-wrap text-sm">{c.content}</p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="fixed bottom-0 left-1/2 z-40 w-full max-w-md -translate-x-1/2 border-t border-border bg-background/95 px-3 pb-24 pt-3 backdrop-blur-xl">
        <div className="flex items-end gap-2">
          <Textarea rows={1} value={text} onChange={e => setText(e.target.value)} placeholder="Write a reply..." className="resize-none rounded-2xl" maxLength={1000} />
          <Button onClick={submit} disabled={busy || !text.trim()} className="h-10 w-10 shrink-0 rounded-2xl bg-gradient-primary p-0 text-primary-foreground">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>
        <label className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
          <Switch checked={anonymousMode || anon} disabled={anonymousMode} onCheckedChange={setAnon} />
          {anonymousMode ? "Anonymous mode is on" : "Reply anonymously"}
        </label>
      </div>
    </div>
  );
}
