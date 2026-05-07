import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Heart, MessageCircle, MoreVertical, Trash2, Flag } from "lucide-react";
import { categoryMeta } from "@/lib/categories";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { useNavigate } from "@tanstack/react-router";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { ReportPostDialog } from "@/components/ReportPostDialog";

export type FeedPost = {
  id: string;
  user_id: string;
  category: string;
  title: string | null;
  content: string;
  is_anonymous: boolean;
  created_at: string;
  profile?: { username: string; display_name: string | null; avatar_url: string | null } | null;
  like_count: number;
  comment_count: number;
  liked_by_me: boolean;
};

export async function fetchFeed(userId: string, category?: string): Promise<FeedPost[]> {
  let query = supabase.from("posts")
    .select("id,user_id,category,title,content,is_anonymous,created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (category) query = query.eq("category", category);
  const { data: posts, error } = await query;
  if (error) throw error;
  if (!posts?.length) return [];

  const ids = posts.map(p => p.id);
  const userIds = Array.from(new Set(posts.map(p => p.user_id)));
  const [{ data: likes }, { data: comments }, { data: myLikes }, { data: profs }] = await Promise.all([
    supabase.from("likes").select("post_id").in("post_id", ids),
    supabase.from("comments").select("post_id").in("post_id", ids),
    supabase.from("likes").select("post_id").in("post_id", ids).eq("user_id", userId),
    supabase.from("profiles").select("id,username,display_name,avatar_url").in("id", userIds),
  ]);
  const lc: Record<string, number> = {};
  const cc: Record<string, number> = {};
  likes?.forEach(l => { lc[l.post_id] = (lc[l.post_id] ?? 0) + 1; });
  comments?.forEach(c => { cc[c.post_id] = (cc[c.post_id] ?? 0) + 1; });
  const mine = new Set(myLikes?.map(l => l.post_id) ?? []);
  const pmap = new Map((profs ?? []).map(p => [p.id, p]));

  return posts.map((p) => ({
    ...p,
    profile: pmap.get(p.user_id) ?? null,
    like_count: lc[p.id] ?? 0,
    comment_count: cc[p.id] ?? 0,
    liked_by_me: mine.has(p.id),
  }));
}

export function PostCard({ post, onChange }: { post: FeedPost; onChange?: () => void }) {
  const { user, isAdmin } = useAuth();
  const nav = useNavigate();
  const cat = categoryMeta(post.category);
  const [liked, setLiked] = useState(post.liked_by_me);
  const [count, setCount] = useState(post.like_count);
  useEffect(() => { setLiked(post.liked_by_me); setCount(post.like_count); }, [post.id, post.liked_by_me, post.like_count]);

  const toggleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) return;
    if (liked) {
      setLiked(false); setCount(c => c - 1);
      await supabase.from("likes").delete().eq("post_id", post.id).eq("user_id", user.id);
    } else {
      setLiked(true); setCount(c => c + 1);
      await supabase.from("likes").insert({ post_id: post.id, user_id: user.id });
    }
  };

  const del = async () => {
    const { error } = await supabase.from("posts").delete().eq("id", post.id);
    if (error) return toast.error(error.message);
    toast.success("Post deleted");
    onChange?.();
  };

  const author = post.is_anonymous ? "Anonymous" : (post.profile?.display_name || post.profile?.username || "Student");
  const canDelete = user?.id === post.user_id || isAdmin;

  return (
    <article
      onClick={() => nav({ to: "/posts/$postId", params: { postId: post.id } })}
      className="cursor-pointer rounded-3xl border border-border bg-card p-4 shadow-soft transition hover:shadow-card"
    >
      <div className="mb-2 flex items-center gap-3">
        <div
          className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold text-white"
          style={{ background: post.is_anonymous ? "var(--color-muted-foreground)" : "var(--gradient-primary)" }}
        >
          {post.is_anonymous ? "?" : (post.profile?.avatar_url
            ? <img src={post.profile.avatar_url} alt="" className="h-full w-full rounded-full object-cover" />
            : author.charAt(0).toUpperCase())}
        </div>
        <div className="flex-1 leading-tight">
          <p className="text-sm font-semibold">{author}</p>
          <p className="text-[11px] text-muted-foreground">{formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}</p>
        </div>
        <span
          className="rounded-full px-2.5 py-1 text-[11px] font-medium text-white"
          style={{ background: cat.color }}
        >
          {cat.emoji} {cat.label}
        </span>
        <DropdownMenu>
          <DropdownMenuTrigger onClick={e => e.stopPropagation()} className="rounded-full p-1 text-muted-foreground hover:bg-muted">
            <MoreVertical className="h-4 w-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" onClick={e => e.stopPropagation()}>
            {user && user.id !== post.user_id && (
              <ReportPostDialog
                postId={post.id}
                trigger={
                  <DropdownMenuItem onSelect={e => e.preventDefault()}>
                    <Flag className="mr-2 h-4 w-4" /> Report
                  </DropdownMenuItem>
                }
              />
            )}
            {canDelete && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <DropdownMenuItem onSelect={e => e.preventDefault()} className="text-destructive">
                    <Trash2 className="mr-2 h-4 w-4" /> Delete
                  </DropdownMenuItem>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete this post?</AlertDialogTitle>
                    <AlertDialogDescription>This action can't be undone.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={del} className="bg-destructive text-destructive-foreground">Delete</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {post.title && <h3 className="mb-1 font-semibold">{post.title}</h3>}
      <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">{post.content}</p>
      <div className="mt-3 flex items-center gap-5 text-sm text-muted-foreground">
        <button onClick={toggleLike} className={`flex items-center gap-1.5 transition ${liked ? "text-primary" : "hover:text-foreground"}`}>
          <Heart className={`h-4 w-4 ${liked ? "fill-current" : ""}`} /> {count}
        </button>
        <span className="flex items-center gap-1.5"><MessageCircle className="h-4 w-4" /> {post.comment_count}</span>
      </div>
    </article>
  );
}
