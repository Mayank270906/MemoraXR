/**
 * MemoraXR Multi-Format Note Ingestion & Physical Note OCR Service
 *
 * Supports:
 *  - Plain Text (.txt) & Markdown (.md)
 *  - PDF (.pdf) via pdf-parse v2
 *  - Word (.docx) via mammoth + turndown
 *  - Google Keep (.json / .html / Takeout .zip)
 *  - Notion Export (.zip of Markdown/CSV folders, or .csv)
 *  - Physical Notes OCR (.png, .jpg, .jpeg, .webp) via tesseract.js (+ optional Gemini Vision)
 */

const path = require("path");
const mammoth = require("mammoth");
const TurndownService = require("turndown");
const JSZip = require("jszip");
const { PDFParse } = require("pdf-parse");

const turndown = new TurndownService({ headingStyle: "atx", bulletListMarker: "-" });

function cleanNotionName(filename) {
  // Notion appends a space + 32 hex char ID before extension or folder name
  const base = path.basename(filename, path.extname(filename));
  return base.replace(/\s+[0-9a-f]{32}$/i, "").trim() || base;
}

function parseGoogleKeepJson(rawText, fallbackTitle = "Google Keep Note") {
  const data = JSON.parse(rawText);
  const title = (data.title || fallbackTitle).trim();
  const parts = [];
  if (data.textContent) parts.push(data.textContent.trim());
  if (Array.isArray(data.listContent) && data.listContent.length > 0) {
    const items = data.listContent.map(item => `- [${item.isChecked ? "x" : " "}] ${item.text || ""}`);
    parts.push(items.join("\n"));
  }
  const tags = Array.isArray(data.labels) ? data.labels.map(l => l.name).filter(Boolean) : [];
  return {
    title,
    contentMarkdown: `# ${title}\n\n${parts.join("\n\n")}`.trim(),
    tags
  };
}

async function parsePdfBuffer(buffer) {
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    const text = (result && result.text) ? result.text.trim() : "";
    return text;
  } finally {
    if (typeof parser.destroy === "function") {
      await parser.destroy().catch(() => {});
    }
  }
}

async function parseDocxBuffer(buffer) {
  const result = await mammoth.convertToHtml({ buffer });
  return turndown.turndown(result.value || "");
}

async function runOcrOnImageBuffer(buffer, mimeType = "image/png") {
  // If user configured a Gemini API key, Vision OCR handles messy handwriting far better
  if (process.env.GEMINI_API_KEY) {
    try {
      const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{
            role: "user",
            parts: [
              { text: "Transcribe these handwritten or printed study notes cleanly into structured Markdown with headings and bullet points. Output only the Markdown." },
              { inlineData: { mimeType, data: buffer.toString("base64") } }
            ]
          }]
        })
      });
      if (res.ok) {
        const data = await res.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text && text.trim()) return { engine: `gemini-vision:${model}`, text: text.trim() };
      }
    } catch (err) {
      console.warn("[OCR] Gemini Vision fallback to Tesseract:", err.message);
    }
  }

  // Local Tesseract.js OCR (zero API keys, offline-capable with local tessdata cache)
  const fs = require("fs");
  const tessCache = path.join(__dirname, "../data/tessdata");
  if (!fs.existsSync(tessCache)) fs.mkdirSync(tessCache, { recursive: true });
  const { createWorker } = require("tesseract.js");
  const worker = await createWorker("eng", 1, { cachePath: tessCache });
  try {
    const ret = await worker.recognize(buffer);
    return {
      engine: "tesseract.js",
      text: (ret?.data?.text || "").trim()
    };
  } finally {
    await worker.terminate();
  }
}

function splitMarkdownIntoTopics(title, markdown) {
  const lines = String(markdown || "").split(/\r?\n/);
  const items = [];
  let current = { title: title || "Imported Notes", lines: [] };

  for (const line of lines) {
    const headingMatch = line.match(/^#{1,2}\s+(.+)$/);
    if (headingMatch) {
      if (current.lines.join("\n").trim()) {
        items.push({
          nodeType: "topic",
          title: current.title,
          contentMarkdown: current.lines.join("\n").trim()
        });
      }
      current = { title: headingMatch[1].trim(), lines: [line] };
    } else {
      current.lines.push(line);
    }
  }

  if (current.lines.join("\n").trim() || items.length === 0) {
    items.push({
      nodeType: "topic",
      title: current.title,
      contentMarkdown: current.lines.join("\n").trim() || String(markdown || "").trim()
    });
  }

  return items;
}

async function importFile({ buffer, originalName, mimeType, sourceHint = "auto" }) {
  const ext = path.extname(originalName || "").toLowerCase();
  const baseTitle = path.basename(originalName || "Imported Notes", ext);

  // 1. Plain Text / Markdown
  if (ext === ".txt" || ext === ".md" || ext === ".markdown") {
    const text = buffer.toString("utf-8");
    return {
      sourceFormat: ext === ".txt" ? "txt" : "markdown",
      items: splitMarkdownIntoTopics(baseTitle, text),
      rawText: text
    };
  }

  // 2. PDF
  if (ext === ".pdf" || mimeType === "application/pdf") {
    const text = await parsePdfBuffer(buffer);
    if (!text) {
      throw new Error("Could not extract embedded text from PDF (if this is a scanned PDF, upload page images for OCR).");
    }
    return {
      sourceFormat: "pdf",
      items: splitMarkdownIntoTopics(baseTitle, text),
      rawText: text
    };
  }

  // 3. Word (.docx)
  if (ext === ".docx" || mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    const md = await parseDocxBuffer(buffer);
    return {
      sourceFormat: "docx",
      items: splitMarkdownIntoTopics(baseTitle, md),
      rawText: md
    };
  }

  // 4. Google Keep JSON
  if (ext === ".json" || sourceHint === "google_keep") {
    const parsed = parseGoogleKeepJson(buffer.toString("utf-8"), baseTitle);
    return {
      sourceFormat: "google_keep",
      items: [{
        nodeType: "topic",
        title: parsed.title,
        contentMarkdown: parsed.contentMarkdown,
        tags: parsed.tags
      }],
      rawText: parsed.contentMarkdown
    };
  }

  // 5. HTML (Google Keep / exported web note)
  if (ext === ".html" || ext === ".htm") {
    const md = turndown.turndown(buffer.toString("utf-8"));
    return {
      sourceFormat: "html",
      items: splitMarkdownIntoTopics(baseTitle, md),
      rawText: md
    };
  }

  // 6. Notion / Google Keep Takeout ZIP Archive
  if (ext === ".zip" || mimeType === "application/zip") {
    const zip = await JSZip.loadAsync(buffer);
    const items = [];
    const rawParts = [];

    const entries = Object.values(zip.files).filter(f => !f.dir);
    for (const entry of entries) {
      const entryExt = path.extname(entry.name).toLowerCase();
      if (entryExt === ".md" || entryExt === ".txt") {
        const content = await entry.async("string");
        const cleanTitle = cleanNotionName(entry.name);
        const folderPath = path.dirname(entry.name);
        const unitName = folderPath && folderPath !== "." ? cleanNotionName(folderPath.split("/")[0]) : null;
        items.push({
          nodeType: "topic",
          unitTitle: unitName,
          title: cleanTitle,
          contentMarkdown: content.trim()
        });
        rawParts.push(content);
      } else if (entryExt === ".json") {
        try {
          const content = await entry.async("string");
          const parsed = parseGoogleKeepJson(content, cleanNotionName(entry.name));
          items.push({
            nodeType: "topic",
            title: parsed.title,
            contentMarkdown: parsed.contentMarkdown,
            tags: parsed.tags
          });
          rawParts.push(parsed.contentMarkdown);
        } catch (_) {
          // Ignore non-Keep JSON metadata files inside archive
        }
      } else if (entryExt === ".html") {
        const html = await entry.async("string");
        const md = turndown.turndown(html);
        items.push({
          nodeType: "topic",
          title: cleanNotionName(entry.name),
          contentMarkdown: md.trim()
        });
        rawParts.push(md);
      }
    }

    if (items.length === 0) {
      throw new Error("No Markdown, text, HTML, or Keep JSON notes found inside ZIP archive.");
    }

    return {
      sourceFormat: sourceHint === "google_keep" ? "google_keep_zip" : "notion_zip",
      items,
      rawText: rawParts.join("\n\n---\n\n")
    };
  }

  // 7. Physical Notes Image OCR
  if ([".png", ".jpg", ".jpeg", ".webp", ".bmp"].includes(ext) || (mimeType && mimeType.startsWith("image/"))) {
    const ocr = await runOcrOnImageBuffer(buffer, mimeType || "image/png");
    const md = `# ${baseTitle} (OCR)\n\n${ocr.text || "(No text recognized — please edit manually.)"}`;
    return {
      sourceFormat: `ocr:${ocr.engine}`,
      items: [{
        nodeType: "topic",
        title: `${baseTitle} (Scanned Notes)`,
        contentMarkdown: md
      }],
      rawText: ocr.text
    };
  }

  throw new Error(`Unsupported file type "${ext || mimeType}". Supported: .txt, .md, .pdf, .docx, .json (Google Keep), .zip (Notion/Keep), .png/.jpg (OCR).`);
}

module.exports = {
  importFile,
  parseGoogleKeepJson,
  parsePdfBuffer,
  parseDocxBuffer,
  runOcrOnImageBuffer,
  splitMarkdownIntoTopics,
  cleanNotionName
};
