// Server helper for the EMBA Strategic Communications coach, run by Vercel.
// It holds the course's Claude API key so students never need one.
// Settings (Vercel > Project > Settings > Environment Variables):
//   ANTHROPIC_API_KEY  the course's Claude API key
//   CLASS_CODE         the code students type once to use the coach
import Anthropic from "@anthropic-ai/sdk";

const MODEL = "claude-opus-5-5";
const MAX_CHARS = 600000; // about 150k tokens of reflections and chat per request
const client = new Anthropic(); // reads ANTHROPIC_API_KEY

function errorCode(e) {
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return "not_set_up";
  if (e instanceof Anthropic.RateLimitError) return "rate_limited";
  if (e instanceof Anthropic.BadRequestError) {
    if (/credit balance/i.test(e.message)) return "no_credit";
    if (/too long|too large|context/i.test(e.message)) return "prompt_too_large";
    return "unreachable";
  }
  return "unreachable";
}

function cleanMessages(messages) {
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 80) return null;
  let total = 0;
  const out = [];
  for (const m of messages) {
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string" || !m.content.trim()) return null;
    total += m.content.length;
    out.push({ role: m.role, content: m.content });
  }
  if (total > MAX_CHARS || out[0].role !== "user") return null;
  return out;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ code: "unreachable" });
  if (!process.env.ANTHROPIC_API_KEY || !process.env.CLASS_CODE) return res.status(500).json({ code: "not_set_up" });

  const given = String(req.headers["x-class-code"] || "").trim().toUpperCase();
  if (given !== process.env.CLASS_CODE.trim().toUpperCase()) return res.status(401).json({ code: "bad_code" });

  const body = req.body || {};
  if (body.check) return res.status(200).json({ ok: true });

  const messages = cleanMessages(body.messages);
  if (!messages) return res.status(413).json({ code: "prompt_too_large" });
  const effort = body.effort === "medium" ? "medium" : "low";

  // Stream newline-delimited JSON: {t:"d", d:text} pieces, then {t:"done", text} or {t:"error", code}.
  res.writeHead(200, { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" });
  const send = (ev) => res.write(JSON.stringify(ev) + "\n");

  const stream = client.beta.messages.stream({
    model: MODEL,
    max_tokens: 16000,
    thinking: { type: "adaptive" },
    output_config: { effort },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default", // if Claude declines, the API retries on a suitable fallback model
    messages,
  });
  res.on("close", () => { if (!res.writableEnded) stream.abort(); });
  stream.on("text", (d) => send({ t: "d", d }));

  try {
    const msg = await stream.finalMessage();
    if (msg.stop_reason === "refusal") send({ t: "error", code: "refused" });
    else send({ t: "done", text: msg.content.filter((b) => b.type === "text").map((b) => b.text).join("") });
  } catch (e) {
    if (!(e instanceof Anthropic.APIUserAbortError)) {
      console.error("Claude request failed:", e?.status, e?.message);
      send({ t: "error", code: errorCode(e) });
    }
  }
  res.end();
}
