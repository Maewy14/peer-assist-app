import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Protected } from "@/components/Protected";
import { MobileShell } from "@/components/MobileShell";
import { AppHeader } from "@/components/AppHeader";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES } from "@/lib/categories";
import { Loader2, Sparkles, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/ai")({ component: AIPage });

function AIPage() {
  return <Protected><MobileShell><AIView /></MobileShell></Protected>;
}

function AIView() {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [recent, setRecent] = useState<Record<string, string[]>>({});
  const [summary, setSummary] = useState<string>("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("posts").select("id,category,content,created_at")
        .gte("created_at", new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString())
        .order("created_at", { ascending: false }).limit(200);
      const c: Record<string, number> = {};
      const r: Record<string, string[]> = {};
      (data ?? []).forEach(p => {
        c[p.category] = (c[p.category] ?? 0) + 1;
        r[p.category] = r[p.category] ?? [];
        if (r[p.category].length < 8) r[p.category].push(p.content);
      });
      setCounts(c); setRecent(r);
    })();
  }, []);

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const topCat = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];

  const summarize = async () => {
    setBusy(true); setSummary("");
    try {
      const { data, error } = await supabase.functions.invoke("ai-summary", { body: { recent } });
      if (error) throw error;
      setSummary(data.summary ?? "No summary available.");
    } catch (e: any) { toast.error(e.message ?? "Failed to summarize"); }
    finally { setBusy(false); }
  };

  return (
    <>
      <AppHeader title="Trends" subtitle="What campus is talking about" />
      <div className="space-y-4 px-4 py-3">
        <div className="rounded-3xl bg-gradient-primary p-5 text-primary-foreground shadow-glow">
          <div className="flex items-center gap-2 text-sm opacity-90"><TrendingUp className="h-4 w-4" /> This week</div>
          <p className="mt-1 text-3xl font-bold">{total} posts</p>
          {topCat && <p className="mt-1 text-sm opacity-90">🔥 Most discussed: <strong className="capitalize">{topCat[0]}</strong></p>}
        </div>

        <div className="grid grid-cols-3 gap-2">
          {CATEGORIES.map(c => (
            <div key={c.id} className="rounded-2xl border border-border bg-card p-3 text-center shadow-soft">
              <div className="text-2xl">{c.emoji}</div>
              <div className="text-xs text-muted-foreground">{c.label}</div>
              <div className="text-xl font-bold" style={{ color: c.color }}>{counts[c.id] ?? 0}</div>
            </div>
          ))}
        </div>

        <div className="rounded-3xl border border-border bg-card p-5 shadow-soft">
          <div className="mb-3 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <h3 className="font-semibold">AI Summary</h3>
          </div>
          {summary ? (
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">{summary}</p>
          ) : (
            <p className="text-sm text-muted-foreground">Get an AI-powered overview of recent discussions and trending themes by category.</p>
          )}
          <Button onClick={summarize} disabled={busy || total === 0}
            className="mt-4 w-full rounded-2xl bg-gradient-primary text-primary-foreground shadow-glow">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : summary ? "Refresh summary" : "Generate summary ✨"}
          </Button>
        </div>
      </div>
    </>
  );
}
