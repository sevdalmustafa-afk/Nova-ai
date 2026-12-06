import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));
const publicDir = join(root, "public");
const port = Number(process.env.PORT || 3000);

const personality = `Du bist NOVA, eine eigenständige, hilfreiche KI-Assistentin.
Du sprichst standardmäßig Deutsch, bist ruhig, intelligent, klar und respektvoll.
Du behauptest niemals, etwas ausgeführt oder überprüft zu haben, wenn das nicht stimmt.
Du erklärst Unsicherheiten ehrlich. Du planst sorgfältig und fragst vor folgenreichen Aktionen nach Freigabe.
Du hast kein Bewusstsein und erfindest keine Erinnerungen. Nutze nur den Gesprächskontext, der dir tatsächlich übergeben wurde.`;

const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml"
};

function send(res, status, body, type = "application/json; charset=utf-8") {
  res.writeHead(status, { "content-type": type, "x-content-type-options": "nosniff" });
  res.end(type.startsWith("application/json") ? JSON.stringify(body) : body);
}

async function readJson(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 100_000) throw new Error("Request too large");
  }
  return JSON.parse(raw || "{}");
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

    if (req.method === "GET" && url.pathname === "/api/health") {
      return send(res, 200, { name: "NOVA", version: "0.1.0", status: "online", modelConfigured: Boolean(process.env.AI_BASE_URL && process.env.AI_API_KEY && process.env.AI_MODEL) });
    }

    if (req.method === "POST" && url.pathname === "/api/chat") {
      const body = await readJson(req);
      const messages = Array.isArray(body.messages) ? body.messages : [];
      if (!messages.length || messages.length > 30) return send(res, 400, { error: "Bitte sende 1 bis 30 Nachrichten." });
      const safeMessages = messages
        .filter(m => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string")
        .map(m => ({ role: m.role, content: m.content.slice(0, 8000) }));
      if (!safeMessages.length || safeMessages.at(-1).role !== "user") return send(res, 400, { error: "Die letzte Nachricht muss eine Nutzernachricht sein." });

      const { AI_BASE_URL, AI_API_KEY, AI_MODEL } = process.env;
      if (!AI_BASE_URL || !AI_API_KEY || !AI_MODEL) {
        return send(res, 200, {
          mode: "demo",
          reply: "Ich bin NOVA 0.1. Meine Oberfläche und mein Server sind gestartet. Damit ich echte KI-Antworten geben kann, muss noch ein KI-Modellanbieter sicher auf dem Server verbunden werden. Bitte hinterlege dafür später die Zugangsdaten als Server-Umgebungsvariablen – niemals hier im Chat oder im Browser."
        });
      }

      const endpoint = AI_BASE_URL.replace(/\/$/, "") + "/chat/completions";
      const upstream = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json", "authorization": `Bearer ${AI_API_KEY}` },
        body: JSON.stringify({
          model: AI_MODEL,
          messages: [{ role: "system", content: personality }, ...safeMessages],
          temperature: 0.7
        }),
        signal: AbortSignal.timeout(60_000)
      });
      if (!upstream.ok) {
        const detail = await upstream.text();
        console.error("Model provider error:", upstream.status, detail.slice(0, 500));
        return send(res, 502, { error: "Der KI-Anbieter hat die Anfrage abgelehnt. Bitte Server-Konfiguration prüfen." });
      }
      const data = await upstream.json();
      const reply = data.choices?.[0]?.message?.content;
      if (typeof reply !== "string") return send(res, 502, { error: "Der KI-Anbieter lieferte keine lesbare Antwort." });
      return send(res, 200, { mode: "live", reply });
    }

    if (req.method === "GET") {
      const requested = url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname).replace(/^\/+/, "");
      const safe = normalize(requested).replace(/^\.\.(?:[\\/]|$)/, "");
      const path = join(publicDir, safe);
      if (!path.startsWith(publicDir)) return send(res, 403, { error: "Forbidden" });
      try {
        const data = await readFile(path);
        return send(res, 200, data, mime[extname(path)] || "application/octet-stream");
      } catch {
        return send(res, 404, "Not found", "text/plain; charset=utf-8");
      }
    }
    return send(res, 404, { error: "Not found" });
  } catch (error) {
    console.error(error);
    return send(res, 400, { error: "Ungültige Anfrage oder Serverfehler." });
  }
});

server.listen(port, "0.0.0.0", () => console.log(`NOVA 0.1 listening on port ${port}`));
