import { Router, type IRouter } from "express";

const router: IRouter = Router();

const XAI_API = "https://api.x.ai/v1/chat/completions";

// POST /api/intel — Match intelligence via xAI Grok with live web search
// Key stays server-side (XAI_API_KEY env var), never exposed to the browser.
router.post("/intel", async (req, res) => {
  const apiKey = process.env.XAI_API_KEY || "";

  if (!apiKey) {
    res.status(401).json({ error: "Missing XAI_API_KEY env var. Add it in Replit Secrets." });
    return;
  }

  const { prompt, match } = req.body as { prompt?: string; match?: Record<string, string> };

  if (!prompt) {
    res.status(400).json({ error: "Missing prompt in request body." });
    return;
  }

  try {
    const response = await fetch(XAI_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "grok-3-latest",
        max_tokens: 2000,
        // Enable Grok's live search — equivalent to web_search_20250305 on Anthropic
        search_parameters: { mode: "auto" },
        messages: [
          {
            role: "system",
            content:
              "You are a cricket intelligence analyst for IPL 2026. " +
              "Use live web search to find current, accurate match information. " +
              "Always return valid JSON only — no markdown, no preamble.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
      }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({})) as Record<string, unknown>;
      res.status(response.status).json({
        error: (err as { error?: { message?: string } }).error?.message || `xAI error ${response.status}`,
      });
      return;
    }

    const data = await response.json() as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content ?? "";

    res.json({ text });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ error: msg });
  }
});

export default router;
