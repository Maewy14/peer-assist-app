import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { CATEGORIES } from "@/lib/categories";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger
} from "@/components/ui/dialog";
import { Plus, Loader2 } from "lucide-react";
import { toast } from "sonner";

export function CreatePostButton({ onCreated }: { onCreated?: () => void }) {
  const { user, anonymousMode } = useAuth();
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<string>("general");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [busy, setBusy] = useState(false);
  const effectiveAnon = anonymousMode || anonymous;

  const submit = async () => {
    if (!user) return;
    if (!content.trim()) return toast.error("Write something first 💭");
    setBusy(true);
    const { error } = await supabase.from("posts").insert({
      user_id: user.id, category, title: title.trim() || null, content: content.trim(), is_anonymous: effectiveAnon,
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Posted! ✨");
    setOpen(false); setTitle(""); setContent(""); setAnonymous(false); setCategory("general");
    onCreated?.();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button className="fixed bottom-24 right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-primary text-primary-foreground shadow-glow transition hover:scale-105 sm:right-[calc(50%-13rem)]">
          <Plus className="h-7 w-7" />
        </button>
      </DialogTrigger>
      <DialogContent className="rounded-3xl">
        <DialogHeader><DialogTitle>Share something 💬</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map(c => (
              <button key={c.id} onClick={() => setCategory(c.id)}
                className={`rounded-full border px-3 py-1.5 text-sm font-medium transition ${category === c.id ? "border-transparent text-white" : "border-border bg-card text-muted-foreground"}`}
                style={category === c.id ? { background: c.color } : {}}>
                {c.emoji} {c.label}
              </button>
            ))}
          </div>
          <Input placeholder="Title (optional)" value={title} onChange={e => setTitle(e.target.value)} maxLength={120} />
          <Textarea placeholder="What's on your mind? Vent, ask, share..." value={content} onChange={e => setContent(e.target.value)}
            rows={5} maxLength={2000} className="resize-none rounded-2xl" />
          <div className="flex items-center justify-between rounded-2xl bg-muted px-4 py-3">
            <div>
              <Label htmlFor="anon" className="text-sm font-medium">Post anonymously</Label>
              <p className="text-xs text-muted-foreground">
                {anonymousMode ? "Anonymous mode is on for your account" : "Hide your name from this post"}
              </p>
            </div>
            <Switch id="anon" checked={effectiveAnon} disabled={anonymousMode} onCheckedChange={setAnonymous} />
          </div>
          <Button onClick={submit} disabled={busy} className="h-11 w-full rounded-2xl bg-gradient-primary text-primary-foreground shadow-glow">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Post"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
