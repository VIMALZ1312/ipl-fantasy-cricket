import { Router, type IRouter } from "express";
import { getMetrics } from "../lib/apiMetrics";

const router: IRouter = Router();

const XAI_RESPONSES_API = "https://api.x.ai/v1/responses";

// POST /api/intel — Match intelligence via xAI Grok 4 with live web search
// Uses Responses API (grok-4-0709) — the only endpoint that supports live web search.
// Key stays server-side (XAI_API_KEY env var), never exposed to the browser.
router.post("/intel", async (req, res) => {
  const apiKey = process.env.XAI_API_KEY || "";

  if (!apiKey) {
    res.status(401).json({ error: "Missing XAI_API_KEY env var. Add it in Replit Secrets." });
    return;
  }

  const { prompt } = req.body as { prompt?: string; match?: Record<string, string> };

  if (!prompt) {
    res.status(400).json({ error: "Missing prompt in request body." });
    return;
  }

  try {
    const response = await fetch(XAI_RESPONSES_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "grok-4-0709",
        tools: [{ type: "web_search" }],
        instructions:
          "You are a cricket intelligence analyst for IPL 2026. " +
          "Use live web search to find current, accurate match information from Cricbuzz, Cricinfo, and IPL official sources. " +
          "Always return valid JSON only — no markdown, no preamble.",
        input: prompt,
      }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({})) as Record<string, unknown>;
      const msg = (err as { error?: string })?.error
        || (err as { message?: string })?.message
        || `xAI error ${response.status}`;
      res.status(response.status).json({ error: msg });
      return;
    }

    const data = await response.json() as {
      output?: Array<{
        type: string;
        content?: Array<{ type: string; text?: string }>;
      }>;
    };

    // Extract text from the message output block
    let text = "";
    for (const block of (data.output || [])) {
      if (block.type === "message") {
        for (const part of (block.content || [])) {
          if (part.type === "output_text" && part.text) {
            text += part.text;
          }
        }
      }
    }

    res.json({ text });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ error: msg });
  }
});

// GET /api/intel/metrics — daily API call counts (admin dashboard, no key required)
router.get("/intel/metrics", (_req, res) => {
  res.json(getMetrics());
});

export default router;
