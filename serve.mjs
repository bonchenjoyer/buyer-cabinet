import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";

const files = new Set([
  "index.html", "style.css", "src/model.js", "src/app.js",
  "data/order.json", "assets/icon.svg", "assets/invoice-demo.pdf"
]);

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf"
};

createServer(async (req, res) => {
  const name = new URL(req.url, "http://localhost").pathname.slice(1) || "index.html";
  if (!files.has(name)) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }
  try {
    const file = await readFile(new URL(name, import.meta.url));
    res.writeHead(200, { "Content-Type": types[extname(name)] });
    res.end(file);
  } catch {
    res.writeHead(500);
    res.end("File could not be read");
  }
}).listen(4173, "127.0.0.1", () => console.log("http://127.0.0.1:4173"));
