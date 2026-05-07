import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Protected } from "@/components/Protected";
import { MobileShell } from "@/components/MobileShell";
import { AppHeader } from "@/components/AppHeader";
import { useTheme } from "@/lib/theme-context";
import { Mail, Lock, ChevronRight, Sun, Moon, LogOut } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/settings")({ component: SettingsPage });

function SettingsPage() {
  return <Protected><MobileShell><Settings /></MobileShell></Protected>;
}

function Settings() {
  const { theme, setTheme } = useTheme();
  const nav = useNavigate();
  const logout = async () => { await supabase.auth.signOut(); nav({ to: "/auth" }); };

  return (
    <>
      <AppHeader title="Settings" subtitle="Account & display" />
      <div className="space-y-3 px-4 py-3">

        <div className="rounded-3xl border border-border bg-card p-5 shadow-soft">
          <h3 className="mb-3 text-sm font-semibold">Display</h3>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => setTheme("light")}
              className={`rounded-2xl border-2 p-4 text-center transition ${theme === "light" ? "border-primary bg-primary/10" : "border-border bg-muted"}`}>
              <div className="text-3xl">☀️</div>
              <p className="mt-1 text-sm font-medium">Light</p>
            </button>
            <button onClick={() => setTheme("dark")}
              className={`rounded-2xl border-2 p-4 text-center transition ${theme === "dark" ? "border-primary bg-primary/10" : "border-border bg-muted"}`}>
              <div className="text-3xl">🌙</div>
              <p className="mt-1 text-sm font-medium">Dark</p>
            </button>
          </div>
        </div>

        <SettingLink to="/settings/change-email" icon={<Mail className="h-4 w-4" />} title="Change email" desc="Update the email tied to your account" />
        <SettingLink to="/settings/change-password" icon={<Lock className="h-4 w-4" />} title="Change password" desc="Verify current password, then set a new one" />

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" className="h-12 w-full rounded-2xl border-destructive/30 text-destructive hover:bg-destructive/10">
              <LogOut className="mr-2 h-4 w-4" /> Log out
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Log out?</AlertDialogTitle>
              <AlertDialogDescription>You'll need to sign in again.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={logout}>Log out</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </>
  );
}

function SettingLink({ to, icon, title, desc }: { to: string; icon: React.ReactNode; title: string; desc: string }) {
  return (
    <Link to={to} className="flex items-center gap-3 rounded-3xl border border-border bg-card p-5 shadow-soft transition hover:shadow-card">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">{icon}</span>
      <div className="flex-1">
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-xs text-muted-foreground">{desc}</p>
      </div>
      <ChevronRight className="h-5 w-5 text-muted-foreground" />
    </Link>
  );
}
