import { build } from "esbuild";
import { readFileSync as read, writeFileSync } from "node:fs";
const js = (
  await build({
    entryPoints: ["app.js"],
    loader: { ".svg": "text" },
    bundle: true,
    minify: true,
    write: false,
  })
).outputFiles[0].text;
const font = read(
  "node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
).toString("base64");
writeFileSync(
  "index.html",
  `<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>StateHireReady • California jobs</title><style>@font-face{font-family:DM;src:url(data:font/woff2;base64,${font});font-weight:100 900}${read("style.css")}</style><body><header></header><main></main><footer></footer><script>${js}</script></body></html>`,
);
import { copyFileSync, mkdirSync } from "node:fs";
mkdirSync("public", { recursive: true });
copyFileSync("index.html", "public/index.html");
copyFileSync(
  "node_modules/pdfjs-dist/build/pdf.worker.min.mjs",
  "public/pdf.worker.min.mjs",
);
copyFileSync("std678.pdf","public/std678.pdf");
