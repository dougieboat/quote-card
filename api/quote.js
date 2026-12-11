import { handle } from "../lib/render.js";

// GET /api/quote?interval=10&count=6&category=data,faith&theme=auto&bg=card&width=600
export default function handler(req, res) {
  const url = new URL(req.url, "http://localhost");
  handle(Object.fromEntries(url.searchParams), res);
}
