import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, KeyRound, CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/reset-password")({ component: ResetPage });

function ResetPage() {
  const nav = useNavigate();
  const [ready, setReady] = useState(false);
  const [pwd, setPwd] = useState("");
  const [confirm, setConfirm] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // Supabase recovery sets the session via the magic link; just verify session exists.
    supabase.auth.getSession().then(({ data }) => setReady(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const matches = pwd.length >= 8 && pwd === confirm;
  const submit = async () => {
    if (!matches) return;
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pwd });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Password updated! Please sign in.");
    await supabase.auth.signOut();
    nav({ to: "/auth" });
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-soft">
      <div className="absolute inset-0 bg-gradient-hero" />
      <div className="relative mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-10">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-primary shadow-glow">
            <KeyRound className="h-8 w-8 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold">Set a new password</h1>
        </div>
        <div className="rounded-3xl border border-border bg-card p-6 shadow-card space-y-3">
          {!ready ? (
            <p className="text-sm text-muted-foreground">Waiting for recovery link… open the link from your email.</p>
          ) : (
            <>
              <div className="space-y-1.5">
                <Label>New password</Label>
                <Input type="password" value={pwd} onChange={e => setPwd(e.target.value)} minLength={8} />
              </div>
              <div className="space-y-1.5">
                <Label>Confirm new password</Label>
                <div className="relative">
                  <Input type="password" value={confirm} onChange={e => { setConfirm(e.target.value); setTouched(true); }} minLength={8} className="pr-10" />
                  {matches && <CheckCircle2 className="absolute right-2 top-1/2 -translate-y-1/2 h-5 w-5 text-green-500" />}
                </div>
                {touched && !matches && confirm.length > 0 && (
                  <p className="text-xs text-destructive">Password is not matched.</p>
                )}
              </div>
              <Button onClick={submit} disabled={!matches || busy} className="h-11 w-full rounded-2xl bg-gradient-primary text-primary-foreground">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Update password"}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
