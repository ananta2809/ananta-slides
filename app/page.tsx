"use client";

import { useState } from "react";

interface Slide {
  title:    string;
  subtitle: string;
  bullets:  string[];
}

interface Resp {
  ok:               boolean;
  reason?:          string;
  deck_id?:         string;
  pdf_url?:         string;
  share_url?:       string;
  slide_count?:     number;
  size_kb?:         number;
  outline?:         Slide[];
  outline_seconds?: number;
  render_seconds?:  number;
  free_used?:       number;
  free_limit?:      number;
  used?:            number;
  limit?:           number;
}

const APEX = "https://anantatrade.com";

export default function Home() {
  const [topic, setTopic]       = useState("");
  const [audience, setAudience] = useState("");
  const [slideCount, setSlideCount] = useState(10);
  const [tone, setTone]         = useState("professional, sharp, no fluff");
  const [out, setOut]           = useState<Resp | null>(null);
  const [err, setErr]           = useState("");
  const [busy, setBusy]         = useState(false);
  const [progress, setProgress] = useState("");

  async function generate() {
    if (!topic.trim() || busy) return;
    setErr(""); setOut(null); setBusy(true);
    setProgress("Llama-3.1 drafting outline + Playwright rendering PDF…");
    try {
      const r = await fetch("/api/slides/generate", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic, audience: audience || "general audience",
          slide_count: slideCount,
          tone,
        }),
      });
      const d: Resp = await r.json();
      if (!d.ok) {
        if (d.reason === "quota_exceeded")
          setErr(`Free quota reached (${d.used}/${d.limit} decks this month). Upgrade →`);
        else if (d.reason === "topic_5_to_300_chars")
          setErr("Topic must be 5-300 characters.");
        else if (d.reason === "llm_outline_failed")
          setErr("Llama failed to produce a valid outline. Try simpler topic.");
        else if (d.reason === "pdf_render_failed")
          setErr("Outline produced, but PDF render failed. Try fewer slides.");
        else setErr(`Generation failed: ${d.reason ?? "unknown"}`);
      } else {
        setOut(d);
      }
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Network error");
    } finally { setBusy(false); setProgress(""); }
  }

  function pdfFullUrl(): string {
    if (!out?.pdf_url) return "#";
    return APEX + out.pdf_url;
  }

  return (
    <main>
      <h1>ANANTA Slides</h1>
      <p>
        Type a topic. Llama-3.1 drafts a structured outline, Playwright
        renders an 8-30 page PDF deck in seconds. Privacy-first —
        everything runs on a Mac Mini, your topic and outline never
        touch a third-party API.
      </p>

      <div style={{
          display: "flex", gap: 14, flexWrap: "wrap",
          marginBottom: 18, fontSize: 13, color: "#a9b0bd",
      }}>
        <span style={pill}>🔒 Local Llama-3.1 — never touches OpenAI</span>
        <span style={pill}>📄 PDF export, not just HTML viewer</span>
        <span style={pill}>✨ 3 free decks/month, no card</span>
      </div>

      <div style={{
          margin: "20px 0 24px", maxWidth: 320,
          marginLeft: "auto", marginRight: "auto",
          borderRadius: 14, overflow: "hidden",
          border: "1px solid #1e242c", background: "#0a0e16",
      }}>
        <video src="/slides-demo.mp4"
               poster="/slides-demo-poster.png"
               autoPlay muted loop playsInline
               style={{ width: "100%", display: "block" }}
               aria-label="ANANTA Slides demo — AI deck generator" />
      </div>

      <div style={{ marginBottom: 16 }}>
        <label htmlFor="t" style={{
            display: "block", marginBottom: 6,
            fontSize: 13, color: "#c8cedb", fontWeight: 500,
        }}><strong>Topic</strong></label>
        <textarea
          id="t" value={topic}
          onChange={(e) => setTopic(e.target.value)}
          rows={3}
          placeholder="What's the deck about? E.g. 'Series-A pitch for an AI sales-call platform targeting Indian SMBs'"
          spellCheck={false}
        />
      </div>

      <div style={{ display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 14, marginBottom: 16 }}>
        <div>
          <label htmlFor="a" style={{
              display: "block", marginBottom: 6,
              fontSize: 13, color: "#c8cedb",
          }}>Audience</label>
          <input
            id="a" value={audience}
            onChange={(e) => setAudience(e.target.value)}
            placeholder="e.g. Series-A VCs"
            style={inputStyle} />
        </div>
        <div>
          <label htmlFor="t2" style={{
              display: "block", marginBottom: 6,
              fontSize: 13, color: "#c8cedb",
          }}>Tone</label>
          <input
            id="t2" value={tone}
            onChange={(e) => setTone(e.target.value)}
            placeholder="e.g. confident, technical"
            style={inputStyle} />
        </div>
      </div>

      <div style={{ marginBottom: 16 }}>
        <label htmlFor="n" style={{
            display: "block", marginBottom: 6,
            fontSize: 13, color: "#c8cedb",
        }}>Slides ({slideCount})</label>
        <input
          id="n" type="range" min="5" max="30" value={slideCount}
          onChange={(e) => setSlideCount(parseInt(e.target.value))}
          style={{ width: "100%" }} />
        <div style={{ display: "flex", justifyContent: "space-between",
                       fontSize: 12, color: "#6b7280" }}>
          <span>5</span><span>30 (Pro)</span>
        </div>
      </div>

      <button className="cta" onClick={generate}
              disabled={!topic.trim() || busy}>
        {busy ? (progress || "Generating…") : "Generate deck"}
      </button>

      {err && <p className="err">{err}</p>}

      {out?.ok && (
        <section className="output">
          <h2>Deck ready</h2>

          <div style={{
              background: "#0a0e16", border: "1px solid #1e242c",
              borderRadius: 10, padding: "20px 24px",
              fontSize: 14, color: "#dde", marginBottom: 14,
          }}>
            <div style={{ marginBottom: 14 }}>
              <strong style={{color:"#fff",fontSize:18}}>
                {out.slide_count} slides
              </strong>{" "}
              · {out.size_kb} KB ·
              outline {out.outline_seconds}s · render {out.render_seconds}s
            </div>
            <a href={pdfFullUrl()} target="_blank" rel="noopener"
               style={{
                 display: "inline-block",
                 background: "#FFB400",
                 color: "#0a0e16",
                 padding: "12px 24px",
                 borderRadius: 10,
                 fontWeight: 600,
                 textDecoration: "none",
                 marginRight: 10,
               }}>
              Download PDF →
            </a>
            {out.share_url && (
              <a href={out.share_url} target="_blank" rel="noopener"
                 style={{
                   display: "inline-block",
                   background: "transparent",
                   color: "#a9b0bd",
                   padding: "12px 20px",
                   borderRadius: 10,
                   border: "1px solid #1e242c",
                   textDecoration: "none",
                   fontSize: 14,
                   marginRight: 10,
                 }}>
                Public share page →
              </a>
            )}
            <span style={{ fontSize: 12, color: "#6b7280" }}>
              {out.free_limit
                ? `Free tier: ${out.free_used}/${out.free_limit} decks this month`
                : "Pro plan · unlimited"}
            </span>
          </div>

          {out.share_url && (
            <div style={{
                background: "#0a0e16", border: "1px solid #1e242c",
                borderRadius: 10, padding: "16px 20px",
                fontSize: 13, color: "#a9b0bd", marginBottom: 14,
            }}>
              💡 <strong style={{color:"#fff"}}>Share this deck</strong>
              {" "}— anyone with the public URL can view (PDF embed +
              share buttons). Free-tier decks expire after 1 hour;
              upgrade to keep them for 30 days or longer.
              <div style={{
                  marginTop: 10, padding: "8px 12px",
                  background: "#070a10", borderRadius: 6,
                  fontFamily: "ui-monospace,SFMono-Regular,Menlo,monospace",
                  fontSize: 12, color: "#dde",
                  overflow: "auto", whiteSpace: "nowrap",
              }}>
                {out.share_url}
              </div>
              <button
                onClick={() => navigator.clipboard.writeText(out.share_url ?? "")}
                style={{
                  marginTop: 8, background: "transparent",
                  color: "#FFB400", border: "1px solid #1e242c",
                  padding: "6px 14px", borderRadius: 6,
                  fontSize: 12, cursor: "pointer",
                }}>
                Copy share link
              </button>
            </div>
          )}

          <details>
            <summary style={{ cursor: "pointer", color: "#a9b0bd",
                                fontSize: 13, padding: "6px 0" }}>
              Preview outline ({out.outline?.length} slides)
            </summary>
            <div style={{ marginTop: 10 }}>
              {out.outline?.map((s, i) => (
                <div key={i} style={{
                    background: "#070a10",
                    border: "1px solid #1e242c",
                    borderLeft: "3px solid #FFB400",
                    borderRadius: 6,
                    padding: "12px 16px",
                    marginBottom: 8,
                }}>
                  <div style={{ color: "#FFB400", fontSize: 11,
                                 fontWeight: 600, letterSpacing: "0.06em",
                                 textTransform: "uppercase",
                                 marginBottom: 6 }}>
                    Slide {i+1}
                  </div>
                  <div style={{ color: "#fff", fontSize: 16,
                                 fontWeight: 600, marginBottom: 4 }}>
                    {s.title}
                  </div>
                  {s.subtitle && (
                    <div style={{ color: "#a8c8dc", fontSize: 14,
                                   marginBottom: 8 }}>
                      {s.subtitle}
                    </div>
                  )}
                  {s.bullets?.length ? (
                    <ul style={{ margin: 0, paddingLeft: 20,
                                 color: "#cfd5e0", fontSize: 13,
                                 lineHeight: 1.55 }}>
                      {s.bullets.map((b, j) => <li key={j}>{b}</li>)}
                    </ul>
                  ) : null}
                </div>
              ))}
            </div>
          </details>
        </section>
      )}

      <footer>
        <p>
          <strong>Privacy:</strong> your topic and audience are sent
          only to a local Llama-3.1 on a Mac Mini M4 Pro. The PDF is
          rendered locally via Playwright Chromium. Free-tier decks
          are auto-deleted after 1 hour.
        </p>
        <p>
          Pricing: <a href="/pricing">Starter ₹499/mo · Pro ₹1,499/mo</a>
          {" "}— free tier: 3 decks/month, no card required.
        </p>
      </footer>
    </main>
  );
}

const pill: React.CSSProperties = {
  background:    "#0f1722",
  padding:       "6px 12px",
  borderRadius:  6,
  border:        "1px solid #1e242c",
};

const inputStyle: React.CSSProperties = {
  width:        "100%",
  background:   "#0f1218",
  color:        "#e6e9ef",
  border:       "1px solid #1e242c",
  borderRadius: 8,
  padding:      "10px 12px",
  fontSize:     14,
};
