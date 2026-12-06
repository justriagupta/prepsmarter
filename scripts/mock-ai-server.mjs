import { createServer } from "node:http";

// Minimal OpenAI-compatible mock so we can exercise the full generation
// pipeline (server action -> provider call -> normalize -> preview -> save)
// without a real API key.
const PORT = Number(process.env.MOCK_AI_PORT || 4444);

const CARDS = [
  {
    front: "What is mitosis?",
    back: "Cell division that produces two genetically identical daughter cells",
  },
  {
    front: "What is osmosis?",
    back: "Movement of water across a semipermeable membrane toward higher solute concentration",
  },
  {
    front: "What is ATP?",
    back: "The molecule cells use as their main short-term energy currency",
  },
];

const server = createServer(async (req, res) => {
  if (req.method !== "POST" || !req.url?.startsWith("/v1/chat/completions")) {
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "not found" }));
    return;
  }

  let body = "";
  for await (const chunk of req) body += chunk;

  let userText = "";
  try {
    const payload = JSON.parse(body);
    userText = payload.messages?.find((m) => m.role === "user")?.content ?? "";
    if (payload.response_format) {
      console.error("[mock-ai] request used json_schema response_format");
    }
  } catch {
    console.error("[mock-ai] could not parse request body");
  }

  const content = JSON.stringify({ deckName: "Mock Cell Biology", cards: CARDS });

  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(
    JSON.stringify({
      id: "mock-completion",
      object: "chat.completion",
      model: "mock-model",
      choices: [
        {
          index: 0,
          message: { role: "assistant", content },
          finish_reason: "stop",
        },
      ],
    }),
  );

  console.error(`[mock-ai] replied to ${userText.length} chars of input`);
});

server.listen(PORT, () => {
  console.error(`[mock-ai] listening on http://localhost:${PORT}/v1`);
});
