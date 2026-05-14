import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Protected } from "@/components/Protected";
import { MobileShell } from "@/components/MobileShell";
import { AppHeader } from "@/components/AppHeader";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { fetchFeed, PostCard, FeedPost } from "@/components/PostCard";
import { Camera, Loader2, EyeOff, Settings as SettingsIcon } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { formatDistanceToNow } from "date-fns";

export const Route = createFileRoute("/profile")({ component: ProfilePage });

function ProfilePage() {
  return <Protected><MobileShell><Profile /></MobileShell></Protected>;
}

type CommentRow = { id: string; content: string; is_anonymous: boolean; created_at: string; post_id: string };

function Profile() {
  const { user, anonymousMode, refreshAnonymous } = useAuth();
  const [profile, setProfile] = useState<{ username: string; display_name: string | null; avatar_url: string | null; bio: string | null } | null>(null);
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [tab, setTab] = useState<"posts" | "comments">("posts");
  const [loading, setLoading] = useState(true);
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    if (!user) return;
    const { data } = await supabase.from("profiles").select("username,display_name,avatar_url,bio").eq("id", user.id).maybeSingle();
    setProfile(data);
    const all = await fetchFeed(user.id);
    setPosts(all.filter(p => p.user_id === user.id));
    const { data: cs } = await supabase.from("comments").select("id,content,is_anonymous,created_at,post_id").eq("user_id", user.id).order("created_at", { ascending: false }).limit(100);
    setComments(cs ?? []);
    setLoading(false);
  };
  useEffect(() => { load(); }, [user?.id]);

  const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file || !user) return;
    setUploading(true);
    try {
      const path = `${user.id}/avatar-${Date.now()}.${file.name.split(".").pop()}`;
      const { error: upErr } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const { data: urlData } = supabase.storage.from("avatars").getPublicUrl(path);
      const { error: pErr } = await supabase.from("profiles").update({ avatar_url: urlData.publicUrl }).eq("id", user.id);
      if (pErr) throw pErr;
      toast.success("Profile picture updated!");
      load();
    } catch (e: any) { toast.error(e.message); }
    finally { setUploading(false); }
  };

  const toggleAnon = async (v: boolean) => {
    if (!user) return;
    const { error } = await supabase.from("profiles").update({ anonymous_mode: v }).eq("id", user.id);
    if (error) return toast.error(error.message);
    await refreshAnonymous();
    toast.success(v ? "Anonymous mode ON 👤" : "Anonymous mode OFF");
  };

  return (
    <>
      <AppHeader title="Profile" />
      <div className="px-4 py-3">
        <div className="rounded-3xl bg-gradient-primary p-5 text-primary-foreground shadow-card">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white/20 text-3xl font-bold backdrop-blur overflow-hidden">
                {profile?.avatar_url
                  ? <img src={profile.avatar_url} alt="" className="h-full w-full rounded-full object-cover" />
                  : (profile?.display_name || profile?.username || "U").charAt(0).toUpperCase()}
              </div>
              <button onClick={() => fileRef.current?.click()} className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full bg-card text-foreground shadow-soft">
                {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onUpload} />
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-bold">{profile?.display_name || profile?.username}</h2>
              <p className="text-sm opacity-90">@{profile?.username}</p>
              <p className="mt-1 text-xs opacity-80">{posts.length} posts · {comments.length} comments</p>
            </div>
          </div>
        </div>

        <Link to="/settings" className="mt-4 flex items-center gap-3 rounded-3xl border border-border bg-card p-4 shadow-soft transition hover:shadow-card">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400"><SettingsIcon className="h-4 w-4" /></span>
          <div className="flex-1">
            <p className="text-sm font-bold text-blue-600 dark:text-blue-400 underline-offset-2 hover:underline">Settings</p>
            <p className="text-xs text-muted-foreground">Theme, change email, change password, log out</p>
          </div>
        </Link>

        <div className="mt-4 flex items-center justify-between rounded-3xl border border-border bg-card p-4 shadow-soft">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-accent-foreground"><EyeOff className="h-4 w-4" /></span>
            <div>
              <p className="text-sm font-semibold">Anonymous mode</p>
              <p className="text-xs text-muted-foreground">All your posts & comments will be anonymous</p>
            </div>
          </div>
          <Switch checked={anonymousMode} onCheckedChange={toggleAnon} />
        </div>

        <div className="mt-4 flex rounded-2xl bg-muted p-1">
          <button onClick={() => setTab("posts")} className={`flex-1 rounded-xl px-3 py-2 text-sm font-medium transition ${tab === "posts" ? "bg-card shadow-soft text-foreground" : "text-muted-foreground"}`}>Posts</button>
          <button onClick={() => setTab("comments")} className={`flex-1 rounded-xl px-3 py-2 text-sm font-medium transition ${tab === "comments" ? "bg-card shadow-soft text-foreground" : "text-muted-foreground"}`}>Comments</button>
        </div>

        <div className="mt-3 space-y-3">
          {loading ? <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
          : tab === "posts" ? (
              posts.length === 0
                ? <div className="rounded-3xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No posts yet</div>
                : posts.map(p => <PostCard key={p.id} post={p} onChange={load} />)
            ) : (
              comments.length === 0
                ? <div className="rounded-3xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No comments yet</div>
                : comments.map(c => (
                    <Link key={c.id} to="/posts/$postId" params={{ postId: c.post_id }}
                      className="block rounded-2xl border border-border bg-card p-4 shadow-soft hover:shadow-card transition">
                      <div className="mb-1 flex items-center gap-2 text-xs text-muted-foreground">
                        {c.is_anonymous && <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium">Anonymous</span>}
                        <span>{formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}</span>
                      </div>
                      <p className="whitespace-pre-wrap text-sm">{c.content}</p>
                    </Link>
                  ))
            )
          }
        </div>
      </div>
    </>
  );
}
