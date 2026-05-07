const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const { recent } = await req.json() as { recent: Record<string, string[]> };
    const KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!KEY) throw new Error("LOVABLE_API_KEY not set");

    const blocks = Object.entries(recent ?? {}).map(([cat, items]) =>
      `### ${cat}\n${items.map((t, i) => `${i + 1}. ${t.slice(0, 240)}`).join("\n")}`
    ).join("\n\n");

    const prompt = `You are summarizing recent posts on a university student social platform.
Given the posts grouped by category below, write a short, friendly summary (max ~150 words) that:
- Highlights the trending topics or themes per category
- Notes the overall mood/vibe
- Is encouraging and warm, like a peer

Posts:
${blocks || "(no posts)"}`;

    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: "You write concise, warm summaries for a student community app." },
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!resp.ok) {
      if (resp.status === 429) return new Response(JSON.stringify({ error: "Rate limit hit, try again shortly." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (resp.status === 402) return new Response(JSON.stringify({ error: "AI credits exhausted." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const t = await resp.text();
      throw new Error(`AI gateway: ${resp.status} ${t}`);
    }
    const json = await resp.json();
    const summary = json.choices?.[0]?.message?.content ?? "";
    return new Response(JSON.stringify({ summary }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "error" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
