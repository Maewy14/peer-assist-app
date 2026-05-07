import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Protected } from "@/components/Protected";
import { MobileShell } from "@/components/MobileShell";
import { AppHeader } from "@/components/AppHeader";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { fetchFeed, PostCard, FeedPost } from "@/components/PostCard";
import { Camera, Loader2, Shield } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/profile")({ component: ProfilePage });

function ProfilePage() {
  return <Protected><MobileShell><Profile /></MobileShell></Protected>;
}

function Profile() {
  const { user, isAdmin } = useAuth();
  const [profile, setProfile] = useState<{ username: string; display_name: string | null; avatar_url: string | null; bio: string | null } | null>(null);
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    if (!user) return;
    const { data } = await supabase.from("profiles").select("username,display_name,avatar_url,bio").eq("id", user.id).maybeSingle();
    setProfile(data);
    const all = await fetchFeed(user.id);
    setPosts(all.filter(p => p.user_id === user.id));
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

  return (
    <>
      <AppHeader title="Profile" right={isAdmin ? <Link to="/admin" className="rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground"><Shield className="mr-1 inline h-3 w-3" />Admin</Link> : undefined} />
      <div className="px-4 py-3">
        <div className="rounded-3xl bg-gradient-primary p-5 text-primary-foreground shadow-card">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white/20 text-3xl font-bold backdrop-blur">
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
              <p className="mt-1 text-xs opacity-80">{posts.length} posts</p>
            </div>
          </div>
        </div>

        <h3 className="mb-2 mt-5 px-1 text-sm font-semibold text-muted-foreground">Your posts</h3>
        <div className="space-y-3">
          {loading ? <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
          : posts.length === 0 ? <div className="rounded-3xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No posts yet</div>
          : posts.map(p => <PostCard key={p.id} post={p} onChange={load} />)}
        </div>
      </div>
    </>
  );
}
