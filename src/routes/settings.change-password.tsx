import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Protected } from "@/components/Protected";
import { MobileShell } from "@/components/MobileShell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ChevronLeft, Loader2, Lock, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/settings/change-password")({ component: Page });

function Page() {
  return <Protected><MobileShell><ChangePassword /></MobileShell></Protected>;
}

function ChangePassword() {
  const { user } = useAuth();
  const nav = useNavigate();

  const [step, setStep] = useState<"verify" | "set" | "done">("verify");
  const [oldPwd, setOldPwd] = useState("");
  const [oldErr, setOldErr] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [confirmTouched, setConfirmTouched] = useState(false);
  const [saving, setSaving] = useState(false);

  const verifyOld = async () => {
    if (!user?.email) return;
    setOldErr(null);
    setVerifying(true);
    const { error } = await supabase.auth.signInWithPassword({ email: user.email, password: oldPwd });
    setVerifying(false);
    if (error) {
      setOldErr("Password enter incorrect. Please try again");
      return;
    }
    setStep("set");
  };

  const matches = newPwd.length >= 8 && newPwd === confirmPwd;

  const savePwd = async () => {
    if (!matches) return;
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password: newPwd });
    setSaving(false);
    if (error) return toast.error(error.message);
    setStep("done");
    toast.success("Password updated — please sign in again");
    setTimeout(async () => {
      await supabase.auth.signOut();
      nav({ to: "/auth" });
    }, 2000);
  };

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center gap-2 bg-background/80 px-3 pt-4 pb-2 backdrop-blur-xl">
        <button onClick={() => nav({ to: "/settings" })} className="rounded-full p-2 hover:bg-muted"><ChevronLeft className="h-5 w-5" /></button>
        <h1 className="text-xl font-bold">Change password</h1>
      </header>

      <div className="space-y-4 px-4 py-3">
        {step === "verify" && (
          <div className="space-y-3 rounded-3xl border border-border bg-card p-5 shadow-soft">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-accent-foreground"><Lock className="h-4 w-4" /></span>
              Enter your current password
            </div>
            <div className="space-y-1.5">
              <Label>Current password</Label>
              <Input type="password" value={oldPwd} onChange={e => { setOldPwd(e.target.value); setOldErr(null); }} />
              {oldErr && <p className="text-xs font-medium text-destructive">⚠️ {oldErr}</p>}
            </div>
            <Button onClick={verifyOld} disabled={!oldPwd || verifying} className="h-11 w-full rounded-2xl bg-gradient-primary text-primary-foreground">
              {verifying ? <Loader2 className="h-4 w-4 animate-spin" /> : "Continue"}
            </Button>
          </div>
        )}

        {step === "set" && (
          <div className="space-y-3 rounded-3xl border border-border bg-card p-5 shadow-soft">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-accent-foreground"><Lock className="h-4 w-4" /></span>
              Choose a new password
            </div>
            <div className="space-y-1.5">
              <Label>New password (min 8 chars)</Label>
              <Input type="password" value={newPwd} onChange={e => setNewPwd(e.target.value)} minLength={8} />
            </div>
            <div className="space-y-1.5">
              <Label>Confirm new password</Label>
              <div className="relative">
                <Input
                  type="password"
                  value={confirmPwd}
                  onChange={e => { setConfirmPwd(e.target.value); setConfirmTouched(true); }}
                  minLength={8}
                  className="pr-10"
                />
                {matches && (
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full bg-green-500">
                    <CheckCircle2 className="h-4 w-4 text-white" />
                  </span>
                )}
              </div>
              {confirmTouched && !matches && confirmPwd.length > 0 && (
                <p className="text-xs font-medium text-destructive">Password is not matched.</p>
              )}
            </div>
            <Button onClick={savePwd} disabled={!matches || saving} className="h-11 w-full rounded-2xl bg-gradient-primary text-primary-foreground">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Update password"}
            </Button>
          </div>
        )}

        {step === "done" && (
          <div className="rounded-3xl border border-green-500/30 bg-green-50 dark:bg-green-500/10 p-6 text-center shadow-soft">
            <CheckCircle2 className="mx-auto h-12 w-12 text-green-500" />
            <h2 className="mt-3 text-lg font-bold">Password changed ✓</h2>
            <p className="mt-1 text-sm text-muted-foreground">Your password has been updated successfully. For your security, please sign in again with your new password.</p>
            <Button onClick={async () => { await supabase.auth.signOut(); nav({ to: "/auth" }); }} className="mt-4 rounded-2xl bg-gradient-primary text-primary-foreground">Go to sign in</Button>
          </div>
        )}
      </div>
    </>
  );
}
