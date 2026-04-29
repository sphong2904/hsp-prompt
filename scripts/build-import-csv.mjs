import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function esc(field) {
  if (/[",\r\n]/.test(field)) {
    return `"${field.replace(/"/g, '""')}"`;
  }
  return field;
}

const mdPath = path.join(__dirname, "..", "data", "sheet-source.md");
const md = fs.readFileSync(mdPath, "utf8");
const lines = md.split(/\r?\n/);
const out = [["항목", "프롬프트"]];

for (const line of lines) {
  const t = line.trim();
  if (!t.startsWith("|")) continue;
  const parts = line.split("|").map((s) => s.trim());
  if (parts.length < 4) continue;
  const rowNum = parts[1].replace(/\s+/g, "");
  const cat = parts[2];
  const prompt = parts[3];
  if (!/^\d+$/.test(rowNum)) continue;
  if (cat === "항목" || cat === "---" || cat === "A") continue;
  if (!cat || !prompt) continue;
  const cleaned = prompt
    .replace(/\\\[/g, "[")
    .replace(/\\\]/g, "]")
    .replace(/\\~/g, "~");
  out.push([cat, cleaned]);
}

const csv = out.map((r) => r.map(esc).join(",")).join("\n");
const outPath = path.join(__dirname, "..", "data", "prompts_sheet_import.csv");
fs.writeFileSync(outPath, "\uFEFF" + csv + "\n", "utf8");
console.log("wrote", outPath, "rows", out.length);
