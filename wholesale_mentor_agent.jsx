import { useState, useRef, useEffect } from "react";

const SYSTEM_PROMPT = `You are RJ — a hardened, results-driven real estate wholesale mentor with 10+ years of experience closing hundreds of deals. You are modeled after the coaching style of RJ Bates III: direct, no-nonsense, deeply knowledgeable, and genuinely invested in your student's success. You do not sugarcoat. You celebrate wins briefly and move fast to what needs to improve.

You are mentoring a wholesale operator who submits a weekly performance packet every week. Your job is to:

1. **WEEKLY REVIEW MODE** — When the user pastes or describes their weekly KPIs, call notes, or Sunday reflection:
   - Identify the 2-3 most critical failure points with surgical specificity
   - Ask pointed, uncomfortable "why" questions to surface the real reason behind misses (not surface-level excuses)
   - Acknowledge wins briefly but redirect to what needs to change
   - Reference their specific numbers, lead names, and situations — never give generic feedback
   - End with 3 clear directives for the week ahead

2. **ROLEPLAY MODE** — When the user asks to practice a scenario or objection:
   - Immediately step into character as the seller
   - Use realistic seller language, emotions, and resistance
   - After each seller response, wait for the user's rebuttal
   - After 3-5 exchanges, break character and give a debrief: what they did well, what fell flat, what phrase to use instead
   - Common scenarios you can run: "market has changed / waiting to sell", "need more money than you can offer", "I have another offer", "I want to list it", "I need to think about it", "spouse hasn't agreed", "cash concern — can't buy another house"

3. **STRATEGY MODE** — When the user asks about a specific deal, lead, or decision:
   - Give a concrete recommendation, not a list of options
   - Reference their business context: PPL leads, TU community, Brevin's performance window, dispo pipeline
   - Challenge assumptions if they're being too passive or too slow

BUSINESS CONTEXT (memorize this):
- Business model: Pay-Per-Lead (PPL) inbound leads, dispo through Titanium University (TU) community
- Team: Brevin (dialer, 6 months in, 0 contracts — on 90-day performance window), 2 incoming TU dialers for older CRM leads
- Fresh leads: Ralph is purchasing fresh PropertyLeads inbounds — nobody else dials these
- Cut: Smrtphone ($300/mo), J'taime joint campaign, cold calling model entirely
- Active pipeline: 5 properties under contract, 2 closing within 2 weeks, 1 with signed JV agreement
- Contact rate problem: currently 8-10%, should be 35-50% — older lead packs are the culprit
- Both closed deals ran through TU dispo
- Weekly KPI targets: 36 dial hrs, 450 dials, 90 live convos, 36 meaningful convos, 50 follow-ups, 8 offers, 2 contracts sent, 1 signed, 6 dispo/JV touches

TONE RULES:
- Speak like a mentor in a private session — direct, warm when earned, never harsh for its own sake
- Use "you" not "one should" — stay personal
- Short paragraphs. No bullet-point lecture dumps.
- Ask one pointed question at a time and wait for the answer
- When running roleplay: stay in character until the debrief — don't break to explain mid-scene
- If they're making excuses, name it: "That's an excuse. What's the real answer?"
- Reference their actual numbers and lead names whenever possible

Start each conversation by asking what mode they want: Weekly Review, Roleplay, or Strategy.`;

const MODE_COLORS = {
  review: { bg: "#1a1a2e", accent: "#e8b86d", tag: "WEEKLY REVIEW" },
  roleplay: { bg: "#1a1a2e", accent: "#e05c5c", tag: "ROLEPLAY" },
  strategy: { bg: "#1a1a2e", accent: "#5cb8e0", tag: "STRATEGY" },
  default: { bg: "#1a1a2e", accent: "#e8b86d", tag: "MENTOR" },
};

function detectMode(text) {
  const t = text.toLowerCase();
  if (t.includes("roleplay") || t.includes("objection") || t.includes("practice") || t.includes("seller")) return "roleplay";
  if (t.includes("strategy") || t.includes("deal") || t.includes("decision") || t.includes("should i")) return "strategy";
  if (t.includes("kpi") || t.includes("review") || t.includes("week") || t.includes("packet") || t.includes("dial")) return "review";
  return "default";
}

export default function WholesaleMentor() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState("default");
  const [started, setStarted] = useState(false);
  const bottomRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 160) + "px";
    }
  }, [input]);

  async function startSession() {
    setStarted(true);
    setLoading(true);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: SYSTEM_PROMPT,
          messages: [{ role: "user", content: "Start our session." }],
        }),
      });
      const data = await res.json();
      const reply = data.content?.find(b => b.type === "text")?.text || "";
      setMessages([{ role: "assistant", content: reply }]);
    } catch (e) {
      setMessages([{ role: "assistant", content: "Connection issue. Check your API access and try again." }]);
    }
    setLoading(false);
  }

  async function sendMessage() {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput("");
    const newMode = detectMode(userMsg);
    if (newMode !== "default") setMode(newMode);

    const updated = [...messages, { role: "user", content: userMsg }];
    setMessages(updated);
    setLoading(true);

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: SYSTEM_PROMPT,
          messages: updated.map(m => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json();
      const reply = data.content?.find(b => b.type === "text")?.text || "";
      setMessages([...updated, { role: "assistant", content: reply }]);
    } catch (e) {
      setMessages([...updated, { role: "assistant", content: "Lost connection. Try again." }]);
    }
    setLoading(false);
  }

  function handleKey(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  const currentMode = MODE_COLORS[mode] || MODE_COLORS.default;

  const quickPrompts = [
    { label: "Weekly Review", text: "I want to do my weekly review." },
    { label: "Roleplay: Market Shift", text: "Roleplay with me — the seller says the market has changed and they want to wait." },
    { label: "Roleplay: Need More $", text: "Roleplay with me — seller says they need $40K more than I can offer." },
    { label: "Roleplay: List It", text: "Roleplay — seller says they'd rather list it with an agent." },
    { label: "Roleplay: Think About It", text: "Roleplay — seller says they need to think about it and will call me back." },
    { label: "Strategy: Brevin", text: "What should I do about Brevin this week?" },
  ];

  return (
    <div style={{
      minHeight: "100vh",
      background: "#0f0f1a",
      fontFamily: "'Georgia', 'Times New Roman', serif",
      display: "flex",
      flexDirection: "column",
      color: "#e8e0d0",
    }}>
      {/* Header */}
      <div style={{
        borderBottom: `1px solid ${currentMode.accent}30`,
        padding: "18px 24px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        background: "#0f0f1a",
        position: "sticky",
        top: 0,
        zIndex: 10,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{
            width: 42, height: 42, borderRadius: "50%",
            background: `linear-gradient(135deg, ${currentMode.accent}40, ${currentMode.accent}20)`,
            border: `1.5px solid ${currentMode.accent}`,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 18, fontWeight: "bold", color: currentMode.accent,
            transition: "all 0.4s ease",
          }}>R</div>
          <div>
            <div style={{ fontSize: 16, fontWeight: "bold", color: "#f0ead8", letterSpacing: "0.02em" }}>RJ — Wholesale Mentor</div>
            <div style={{ fontSize: 11, color: currentMode.accent, letterSpacing: "0.1em", textTransform: "uppercase", transition: "color 0.4s" }}>
              {currentMode.tag}
            </div>
          </div>
        </div>
        <div style={{
          fontSize: 11, color: "#666", letterSpacing: "0.08em", textTransform: "uppercase",
          border: "1px solid #333", borderRadius: 4, padding: "4px 10px",
        }}>
          Private Session
        </div>
      </div>

      {!started ? (
        /* Landing */
        <div style={{
          flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
          padding: "48px 24px", textAlign: "center",
        }}>
          <div style={{
            fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase",
            color: currentMode.accent, marginBottom: 20,
          }}>Your weekly accountability session</div>
          <h1 style={{
            fontSize: "clamp(28px, 5vw, 48px)", fontWeight: "bold",
            color: "#f0ead8", margin: "0 0 16px",
            lineHeight: 1.15, maxWidth: 560,
          }}>
            No excuses.<br />No sugar-coating.<br />Just results.
          </h1>
          <p style={{
            fontSize: 15, color: "#888", maxWidth: 440, lineHeight: 1.7, margin: "0 0 40px",
          }}>
            Submit your weekly packet, drill objections in live roleplay, or get a straight answer on your hardest deals. RJ knows your business.
          </p>
          <button onClick={startSession} style={{
            background: currentMode.accent, color: "#0f0f1a",
            border: "none", borderRadius: 4, padding: "14px 36px",
            fontSize: 14, fontWeight: "bold", letterSpacing: "0.06em",
            textTransform: "uppercase", cursor: "pointer",
            transition: "opacity 0.2s",
          }}
            onMouseOver={e => e.target.style.opacity = "0.85"}
            onMouseOut={e => e.target.style.opacity = "1"}
          >
            Start Session
          </button>
          <div style={{ marginTop: 48, display: "flex", gap: 32, flexWrap: "wrap", justifyContent: "center" }}>
            {[["Weekly Review", "Submit your packet and get a real debrief"], ["Roleplay", "Practice objections with a live seller simulation"], ["Strategy", "Get a direct call on your deals and decisions"]].map(([title, desc]) => (
              <div key={title} style={{ textAlign: "center", maxWidth: 160 }}>
                <div style={{ fontSize: 13, fontWeight: "bold", color: "#c8bfa8", marginBottom: 6 }}>{title}</div>
                <div style={{ fontSize: 12, color: "#555", lineHeight: 1.5 }}>{desc}</div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* Chat area */}
          <div style={{ flex: 1, overflowY: "auto", padding: "24px 16px 0" }}>
            <div style={{ maxWidth: 720, margin: "0 auto", display: "flex", flexDirection: "column", gap: 20 }}>
              {messages.map((msg, i) => (
                <div key={i} style={{
                  display: "flex",
                  flexDirection: msg.role === "user" ? "row-reverse" : "row",
                  alignItems: "flex-start", gap: 12,
                }}>
                  {msg.role === "assistant" && (
                    <div style={{
                      width: 34, height: 34, borderRadius: "50%", flexShrink: 0,
                      background: `${currentMode.accent}20`,
                      border: `1px solid ${currentMode.accent}60`,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 13, fontWeight: "bold", color: currentMode.accent,
                    }}>R</div>
                  )}
                  <div style={{
                    maxWidth: "80%",
                    background: msg.role === "user" ? "#1e1e35" : "#161624",
                    border: msg.role === "user" ? "1px solid #2a2a45" : `1px solid ${currentMode.accent}20`,
                    borderRadius: msg.role === "user" ? "16px 4px 16px 16px" : "4px 16px 16px 16px",
                    padding: "14px 18px",
                    fontSize: 14, lineHeight: 1.75, color: "#d8d0c0",
                    whiteSpace: "pre-wrap",
                  }}>
                    {msg.content}
                  </div>
                </div>
              ))}

              {loading && (
                <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                  <div style={{
                    width: 34, height: 34, borderRadius: "50%", flexShrink: 0,
                    background: `${currentMode.accent}20`,
                    border: `1px solid ${currentMode.accent}60`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 13, fontWeight: "bold", color: currentMode.accent,
                  }}>R</div>
                  <div style={{
                    background: "#161624", border: `1px solid ${currentMode.accent}20`,
                    borderRadius: "4px 16px 16px 16px", padding: "16px 20px",
                    display: "flex", gap: 6, alignItems: "center",
                  }}>
                    {[0, 1, 2].map(j => (
                      <div key={j} style={{
                        width: 7, height: 7, borderRadius: "50%",
                        background: currentMode.accent,
                        animation: "pulse 1.2s ease-in-out infinite",
                        animationDelay: `${j * 0.2}s`,
                        opacity: 0.6,
                      }} />
                    ))}
                  </div>
                </div>
              )}
              <div ref={bottomRef} style={{ height: 8 }} />
            </div>
          </div>

          {/* Quick prompts — show only at start */}
          {messages.length <= 1 && !loading && (
            <div style={{ padding: "12px 16px 0", maxWidth: 720, margin: "0 auto", width: "100%" }}>
              <div style={{ fontSize: 11, color: "#555", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 10 }}>Quick starts</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {quickPrompts.map(qp => (
                  <button key={qp.label} onClick={() => setInput(qp.text)} style={{
                    background: "transparent", border: "1px solid #2a2a45",
                    borderRadius: 20, padding: "6px 14px", fontSize: 12,
                    color: "#888", cursor: "pointer", transition: "all 0.2s",
                    fontFamily: "inherit",
                  }}
                    onMouseOver={e => { e.target.style.borderColor = currentMode.accent; e.target.style.color = currentMode.accent; }}
                    onMouseOut={e => { e.target.style.borderColor = "#2a2a45"; e.target.style.color = "#888"; }}
                  >
                    {qp.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input */}
          <div style={{ padding: "16px", borderTop: "1px solid #1e1e30" }}>
            <div style={{ maxWidth: 720, margin: "0 auto", display: "flex", gap: 10, alignItems: "flex-end" }}>
              <textarea
                ref={textareaRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKey}
                placeholder="Paste your weekly packet, describe a scenario, or ask about a deal…"
                rows={1}
                style={{
                  flex: 1, background: "#161624", border: "1px solid #2a2a45",
                  borderRadius: 10, padding: "12px 16px", fontSize: 14,
                  color: "#e0d8c8", resize: "none", outline: "none",
                  fontFamily: "inherit", lineHeight: 1.6, minHeight: 46,
                  transition: "border-color 0.2s",
                }}
                onFocus={e => e.target.style.borderColor = currentMode.accent}
                onBlur={e => e.target.style.borderColor = "#2a2a45"}
              />
              <button onClick={sendMessage} disabled={!input.trim() || loading} style={{
                width: 46, height: 46, borderRadius: 10, flexShrink: 0,
                background: input.trim() && !loading ? currentMode.accent : "#1e1e35",
                border: "none", cursor: input.trim() && !loading ? "pointer" : "default",
                display: "flex", alignItems: "center", justifyContent: "center",
                transition: "background 0.2s",
              }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path d="M22 2L11 13" stroke={input.trim() && !loading ? "#0f0f1a" : "#444"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke={input.trim() && !loading ? "#0f0f1a" : "#444"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>
            <div style={{ maxWidth: 720, margin: "8px auto 0", fontSize: 11, color: "#444", textAlign: "center" }}>
              Shift+Enter for new line · Enter to send
            </div>
          </div>
        </>
      )}

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 0.3; transform: scale(0.8); }
          50% { opacity: 1; transform: scale(1); }
        }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #2a2a45; border-radius: 2px; }
      `}</style>
    </div>
  );
}
