import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Protected } from "@/components/Protected";
import { MobileShell } from "@/components/MobileShell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ChevronLeft, Loader2, Mail, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/settings/change-email")({ component: Page });

function Page() {
  return <Protected><MobileShell><ChangeEmail /></MobileShell></Protected>;
}

function ChangeEmail() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [oldEmail, setOldEmail] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async () => {
    if (!user) return;
    if (oldEmail.trim().toLowerCase() !== (user.email ?? "").toLowerCase()) {
      return toast.error("Current email doesn't match");
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ email: newEmail });
    setBusy(false);
    if (error) return toast.error(error.message);
    setDone(true);
    toast.success("Email updated — please sign in again");
    setTimeout(async () => {
      await supabase.auth.signOut();
      nav({ to: "/auth" });
    }, 2500);
  };

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center gap-2 bg-background/80 px-3 pt-4 pb-2 backdrop-blur-xl">
        <button onClick={() => nav({ to: "/settings" })} className="rounded-full p-2 hover:bg-muted"><ChevronLeft className="h-5 w-5" /></button>
        <h1 className="text-xl font-bold">Change email</h1>
      </header>
      <div className="space-y-4 px-4 py-3">
        {done ? (
          <SuccessBox
            title="Email change requested ✉️"
            desc={`Check ${newEmail} for a verification link. For your security, you've been signed out — sign in again with your new email once verified.`}
            onDone={async () => { await supabase.auth.signOut(); nav({ to: "/auth" }); }}
          />
        ) : (
          <div className="space-y-3 rounded-3xl border border-border bg-card p-5 shadow-soft">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-accent-foreground"><Mail className="h-4 w-4" /></span>
              Verify and update
            </div>
            <div className="space-y-1.5">
              <Label>Current email</Label>
              <Input type="email" value={oldEmail} onChange={e => setOldEmail(e.target.value)} placeholder={user?.email ?? ""} />
            </div>
            <div className="space-y-1.5">
              <Label>New email</Label>
              <Input type="email" value={newEmail} onChange={e => setNewEmail(e.target.value)} placeholder="new@uni.edu" />
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button disabled={!oldEmail || !newEmail || busy} className="h-11 w-full rounded-2xl bg-gradient-primary text-primary-foreground">
                  Change email
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Change your email?</AlertDialogTitle>
                  <AlertDialogDescription>You'll need to verify the new address before it's active.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={submit} disabled={busy}>
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Confirm"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </div>
    </>
  );
}

function SuccessBox({ title, desc, onDone }: { title: string; desc: string; onDone: () => void }) {
  return (
    <div className="rounded-3xl border border-green-500/30 bg-green-50 dark:bg-green-500/10 p-6 text-center shadow-soft">
      <CheckCircle2 className="mx-auto h-12 w-12 text-green-500" />
      <h2 className="mt-3 text-lg font-bold">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
      <Button onClick={onDone} className="mt-4 rounded-2xl bg-gradient-primary text-primary-foreground">Back to Settings</Button>
    </div>
  );
}
