const http = require("http");
const fs = require("fs");
const path = require("path");
const { Readable } = require("stream");

const API = "https://gutendex.com/books/";
const PORT = process.env.PORT || 3000;
const PAGES = {
  "/": ["index.html", "text/html"],
  "/style.css": ["style.css", "text/css"],
  "/app.js": ["app.js", "text/javascript"],
};
const TOPICS = ["christian", "bible", "theology", "sermons", "prayer"];
const TYPES = {
  epub: ["application/epub+zip", "epub"],
  pdf: ["application/pdf", "pdf"],
  txt: ["text/plain", "txt"],
};

function json(res, code, data) {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data));
}

// Returns the download link for one format, or undefined
function findLink(formats, mime) {
  const key = Object.keys(formats).find(
    (k) => k.startsWith(mime) && !formats[k].endsWith(".zip")
  );
  return key && formats[key];
}

async function getJson(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error("Library returned " + r.status);
  return r.json();
}

async function search(url, res) {
  const topic = url.searchParams.get("topic");
  const query = new URLSearchParams({
    copyright: "false",
    topic: TOPICS.includes(topic) ? topic : "christian",
    search: url.searchParams.get("q") || "",
    page: String(parseInt(url.searchParams.get("page"), 10) || 1),
  });
  const data = await getJson(API + "?" + query);
  json(res, 200, {
    more: Boolean(data.next),
    books: data.results.map((b) => ({
      id: b.id,
      title: b.title,
      authors: b.authors.map((a) => a.name).join("; "),
      formats: Object.keys(TYPES).filter((t) => findLink(b.formats, TYPES[t][0])),
    })),
  });
}

async function download(url, res) {
  const id = parseInt(url.searchParams.get("id"), 10);
  const type = url.searchParams.get("type");
  if (!id || !Object.hasOwn(TYPES, type)) return json(res, 400, { error: "Bad request" });

  const book = await getJson(API + id + "/");
  const link = book.copyright === false && findLink(book.formats, TYPES[type][0]);
  if (!link) return json(res, 404, { error: "File not available" });

  const file = await fetch(link);
  if (!file.ok) throw new Error("Download failed: " + file.status);
  const name = book.title.replace(/[^a-z0-9]+/gi, "_").slice(0, 60) || "book";
  res.writeHead(200, {
    "Content-Type": TYPES[type][0],
    "Content-Disposition": `attachment; filename="${name}.${TYPES[type][1]}"`,
  });
  Readable.fromWeb(file.body).on("error", () => res.destroy()).pipe(res);
}

http
  .createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      if (url.pathname === "/api/search") return await search(url, res);
      if (url.pathname === "/api/download") return await download(url, res);
      const page = PAGES[url.pathname];
      if (!page) return json(res, 404, { error: "Not found" });
      const body = fs.readFileSync(path.join(__dirname, page[0]));
      res.writeHead(200, { "Content-Type": page[1] + "; charset=utf-8" });
      res.end(body);
    } catch (err) {
      console.error(err.message);
      if (res.headersSent) res.destroy();
      else json(res, 502, { error: "Could not reach the book library. Try again." });
    }
  })
  .listen(PORT, () => console.log("Open http://localhost:" + PORT));
