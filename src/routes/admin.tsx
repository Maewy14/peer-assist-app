import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Protected } from "@/components/Protected";
import { MobileShell } from "@/components/MobileShell";
import { AppHeader } from "@/components/AppHeader";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ChevronLeft, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/admin")({ component: AdminPage });

function AdminPage() {
  return <Protected requireAdmin><MobileShell><Admin /></MobileShell></Protected>;
}

type Cat = { id: string; label: string; enabled: boolean };

function Admin() {
  const nav = useNavigate();
  const [cats, setCats] = useState<Cat[]>([]);
  const [welcome, setWelcome] = useState("");
  const [posts, setPosts] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data } = await supabase.from("app_settings").select("key,value");
    data?.forEach(s => {
      if (s.key === "categories") setCats(s.value as Cat[]);
      if (s.key === "welcome_message") setWelcome(s.value as string);
    });
    const { data: ps } = await supabase.from("posts").select("id,content,category,created_at").order("created_at", { ascending: false }).limit(50);
    setPosts(ps ?? []);
  };
  useEffect(() => { load(); }, []);

  const saveCats = async () => {
    setBusy(true);
    const { error } = await supabase.from("app_settings").update({ value: cats, updated_at: new Date().toISOString() }).eq("key", "categories");
    setBusy(false);
    if (error) toast.error(error.message); else toast.success("Categories updated");
  };

  const saveWelcome = async () => {
    setBusy(true);
    const { error } = await supabase.from("app_settings").update({ value: welcome, updated_at: new Date().toISOString() }).eq("key", "welcome_message");
    setBusy(false);
    if (error) toast.error(error.message); else toast.success("Welcome message updated");
  };

  const deletePost = async (id: string) => {
    const { error } = await supabase.from("posts").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Post removed");
    load();
  };

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center gap-2 bg-background/80 px-3 pt-4 backdrop-blur-xl">
        <button onClick={() => nav({ to: "/profile" })} className="rounded-full p-2 hover:bg-muted"><ChevronLeft className="h-5 w-5" /></button>
        <AppHeader title="Admin" subtitle="Manage your community" />
      </header>
      <div className="space-y-4 px-4 py-3">
        <div className="rounded-3xl border border-border bg-card p-5 shadow-soft">
          <h3 className="mb-3 font-semibold">Welcome message</h3>
          <Textarea value={welcome} onChange={e => setWelcome(e.target.value)} rows={2} maxLength={200} className="rounded-2xl" />
          <Button onClick={saveWelcome} disabled={busy} className="mt-3 rounded-2xl bg-gradient-primary text-primary-foreground">Save</Button>
        </div>

        <div className="rounded-3xl border border-border bg-card p-5 shadow-soft">
          <h3 className="mb-1 font-semibold">Categories</h3>
          <p className="mb-3 text-xs text-muted-foreground">Toggle which categories users can post in. Rename labels too.</p>
          <div className="space-y-2">
            {cats.map((c, i) => (
              <div key={c.id} className="flex items-center gap-2 rounded-2xl bg-muted px-3 py-2">
                <Input value={c.label} onChange={e => setCats(cs => cs.map((x, j) => j === i ? { ...x, label: e.target.value } : x))} className="h-9 max-w-[160px]" />
                <span className="flex-1 text-xs text-muted-foreground">/{c.id}</span>
                <Switch checked={c.enabled} onCheckedChange={v => setCats(cs => cs.map((x, j) => j === i ? { ...x, enabled: v } : x))} />
              </div>
            ))}
          </div>
          <Button onClick={saveCats} disabled={busy} className="mt-3 rounded-2xl bg-gradient-primary text-primary-foreground">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save categories"}
          </Button>
        </div>

        <div className="rounded-3xl border border-border bg-card p-5 shadow-soft">
          <h3 className="mb-3 font-semibold">Recent posts (moderation)</h3>
          <div className="space-y-2">
            {posts.map(p => (
              <div key={p.id} className="flex items-start gap-2 rounded-2xl bg-muted p-3">
                <div className="flex-1">
                  <p className="text-xs font-medium uppercase text-muted-foreground">{p.category}</p>
                  <p className="line-clamp-2 text-sm">{p.content}</p>
                </div>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive"><Trash2 className="h-4 w-4" /></Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Remove this post?</AlertDialogTitle>
                      <AlertDialogDescription>It will be permanently deleted.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => deletePost(p.id)} className="bg-destructive text-destructive-foreground">Delete</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
