import { Router, type IRouter } from "express";

const router: IRouter = Router();

const ANTHROPIC_API = "https://api.anthropic.com/v1/messages";

router.post("/messages", async (req, res) => {
  // Match GitHub server.js exactly: env var first, client header as fallback
  const apiKey =
    process.env.ANTHROPIC_API_KEY ||
    (req.headers["x-api-key"] as string) ||
    "";

  if (!apiKey) {
    res
      .status(401)
      .json({ error: { message: "Missing API key. Set ANTHROPIC_API_KEY env var or pass x-api-key header." } });
    return;
  }

  try {
    const response = await fetch(ANTHROPIC_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "anthropic-beta": "web-search-2025-03-05",
      },
      body: JSON.stringify(req.body),
    });
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ error: { message: msg } });
  }
});

export default router;
