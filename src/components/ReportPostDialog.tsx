import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Flag, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";

const REASONS = [
  { id: "cyberbullying", label: "🚫 Cyberbullying / Harassment" },
  { id: "hate", label: "💢 Hate speech" },
  { id: "ethnicity", label: "🧑‍🤝‍🧑 Ethnicity / Racism" },
  { id: "religion", label: "🕊️ Religion" },
  { id: "politics", label: "🏛️ Politics" },
  { id: "sensitive", label: "⚠️ Other sensitive content" },
  { id: "spam", label: "📧 Spam" },
  { id: "other", label: "📝 Other" },
];

export function ReportPostDialog({ postId, trigger }: { postId: string; trigger: React.ReactNode }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>("cyberbullying");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!user) return;
    setBusy(true);
    const { error } = await supabase.from("reports").insert({
      post_id: postId, reporter_id: user.id, reason, details: details.trim() || null,
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Report submitted anonymously. Thank you 💜");
    setOpen(false); setDetails(""); setReason("cyberbullying");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild onClick={(e) => e.stopPropagation()}>{trigger}</DialogTrigger>
      <DialogContent onClick={(e) => e.stopPropagation()} className="rounded-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Flag className="h-5 w-5 text-destructive" /> Report post</DialogTitle>
        </DialogHeader>
        <p className="text-xs text-muted-foreground">Reports are anonymous. Our admins will review.</p>
        <div className="space-y-2">
          <Label>Why are you reporting this?</Label>
          <div className="grid grid-cols-1 gap-2">
            {REASONS.map(r => (
              <button key={r.id} type="button" onClick={() => setReason(r.id)}
                className={`rounded-2xl border px-3 py-2 text-left text-sm transition ${reason === r.id ? "border-primary bg-primary/10 text-foreground" : "border-border bg-card text-muted-foreground"}`}>
                {r.label}
              </button>
            ))}
          </div>
          <Label className="mt-3">Additional details (optional)</Label>
          <Textarea value={details} onChange={e => setDetails(e.target.value)} maxLength={500} rows={3} className="rounded-2xl resize-none" placeholder="Tell us more..." />
          <Button disabled={busy} onClick={submit} className="h-11 w-full rounded-2xl bg-destructive text-destructive-foreground">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Submit report"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
