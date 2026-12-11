// Local preview: node scripts/dev-server.js  →  http://localhost:3000
import http from "node:http";
import { readFile } from "node:fs/promises";
import { handle } from "../lib/render.js";

const port = Number(process.env.PORT) || 3000;

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${port}`);
    if (url.pathname === "/api/quote") return handle(Object.fromEntries(url.searchParams), res);
    if (url.pathname === "/" || url.pathname === "/index.html") {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      return res.end(await readFile(new URL("../public/index.html", import.meta.url)));
    }
    if (url.pathname === "/preview") {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      return res.end(await readFile(new URL("./preview.html", import.meta.url)));
    }
    res.statusCode = 404;
    res.end("Not found");
  })
  .listen(port, () => console.log(`quote-card dev server on http://localhost:${port}`));
