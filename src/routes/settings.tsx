import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Protected } from "@/components/Protected";
import { MobileShell } from "@/components/MobileShell";
import { AppHeader } from "@/components/AppHeader";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { LogOut, Mail, Lock, User as UserIcon, Loader2 } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/settings")({ component: SettingsPage });

function SettingsPage() {
  return <Protected><MobileShell><Settings /></MobileShell></Protected>;
}

function Settings() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [username, setUsername] = useState("");
  const [savingName, setSavingName] = useState(false);

  // email change
  const [oldEmail, setOldEmail] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailConfirmOpen, setEmailConfirmOpen] = useState(false);

  // password change
  const [oldPwd, setOldPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [pwdBusy, setPwdBusy] = useState(false);
  const [pwdConfirmOpen, setPwdConfirmOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("username").eq("id", user.id).maybeSingle()
      .then(({ data }) => setUsername(data?.username ?? ""));
  }, [user?.id]);

  const saveUsername = async () => {
    if (!user) return;
    setSavingName(true);
    const { error } = await supabase.from("profiles").update({ username }).eq("id", user.id);
    setSavingName(false);
    if (error) toast.error(error.message); else toast.success("Username updated");
  };

  const doChangeEmail = async () => {
    if (!user) return;
    setEmailBusy(true);
    try {
      if (oldEmail.trim().toLowerCase() !== (user.email ?? "").toLowerCase())
        throw new Error("Current email doesn't match");
      const { error } = await supabase.auth.updateUser({ email: newEmail });
      if (error) throw error;
      toast.success("Email change requested — check your new inbox to confirm");
      setOldEmail(""); setNewEmail("");
    } catch (e: any) { toast.error(e.message); }
    finally { setEmailBusy(false); setEmailConfirmOpen(false); }
  };

  const doChangePwd = async () => {
    if (!user) return;
    setPwdBusy(true);
    try {
      if (newPwd.length < 8) throw new Error("Password must be at least 8 characters");
      if (newPwd !== confirmPwd) throw new Error("New passwords do not match");
      // Verify old password by re-authenticating
      const { error: signErr } = await supabase.auth.signInWithPassword({ email: user.email!, password: oldPwd });
      if (signErr) throw new Error("Current password is incorrect");
      const { error } = await supabase.auth.updateUser({ password: newPwd });
      if (error) throw error;
      toast.success("Password changed ✓");
      setOldPwd(""); setNewPwd(""); setConfirmPwd("");
    } catch (e: any) { toast.error(e.message); }
    finally { setPwdBusy(false); setPwdConfirmOpen(false); }
  };

  const logout = async () => {
    await supabase.auth.signOut();
    nav({ to: "/auth" });
  };

  return (
    <>
      <AppHeader title="Settings" subtitle="Account & privacy" />
      <div className="space-y-4 px-4 py-3">
        <Section icon={<UserIcon className="h-4 w-4" />} title="Username">
          <Input value={username} onChange={e => setUsername(e.target.value)} minLength={3} maxLength={24} />
          <Button onClick={saveUsername} disabled={savingName} className="rounded-2xl bg-gradient-primary text-primary-foreground">
            {savingName ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}
          </Button>
        </Section>

        <Section icon={<Mail className="h-4 w-4" />} title="Change email">
          <div className="space-y-1.5"><Label>Current email</Label><Input type="email" value={oldEmail} onChange={e => setOldEmail(e.target.value)} placeholder={user?.email ?? ""} /></div>
          <div className="space-y-1.5"><Label>New email</Label><Input type="email" value={newEmail} onChange={e => setNewEmail(e.target.value)} /></div>
          <AlertDialog open={emailConfirmOpen} onOpenChange={setEmailConfirmOpen}>
            <AlertDialogTrigger asChild>
              <Button disabled={!oldEmail || !newEmail} className="rounded-2xl bg-gradient-primary text-primary-foreground">Change email</Button>
            </AlertDialogTrigger>
            <ConfirmDialog title="Change your email?" desc="You'll need to verify the new address before it's active." onConfirm={doChangeEmail} busy={emailBusy} />
          </AlertDialog>
        </Section>

        <Section icon={<Lock className="h-4 w-4" />} title="Change password">
          <div className="space-y-1.5"><Label>Current password</Label><Input type="password" value={oldPwd} onChange={e => setOldPwd(e.target.value)} /></div>
          <div className="space-y-1.5"><Label>New password</Label><Input type="password" value={newPwd} onChange={e => setNewPwd(e.target.value)} /></div>
          <div className="space-y-1.5"><Label>Confirm new password</Label><Input type="password" value={confirmPwd} onChange={e => setConfirmPwd(e.target.value)} /></div>
          <AlertDialog open={pwdConfirmOpen} onOpenChange={setPwdConfirmOpen}>
            <AlertDialogTrigger asChild>
              <Button disabled={!oldPwd || !newPwd || !confirmPwd} className="rounded-2xl bg-gradient-primary text-primary-foreground">Change password</Button>
            </AlertDialogTrigger>
            <ConfirmDialog title="Change your password?" desc="You'll stay signed in on this device." onConfirm={doChangePwd} busy={pwdBusy} />
          </AlertDialog>
        </Section>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" className="h-12 w-full rounded-2xl border-destructive/30 text-destructive hover:bg-destructive/10">
              <LogOut className="mr-2 h-4 w-4" /> Log out
            </Button>
          </AlertDialogTrigger>
          <ConfirmDialog title="Log out?" desc="You'll need to sign in again." onConfirm={logout} />
        </AlertDialog>
      </div>
    </>
  );
}

function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3 rounded-3xl border border-border bg-card p-5 shadow-soft">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-accent-foreground">{icon}</span>
        {title}
      </div>
      {children}
    </div>
  );
}

function ConfirmDialog({ title, desc, onConfirm, busy }: { title: string; desc: string; onConfirm: () => void; busy?: boolean }) {
  return (
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{desc}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Cancel</AlertDialogCancel>
        <AlertDialogAction onClick={onConfirm} disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Confirm"}</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  );
}
