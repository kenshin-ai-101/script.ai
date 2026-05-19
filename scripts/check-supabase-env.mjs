import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const envPath = resolve(root, ".env.local");

function parseEnv(text) {
  const out = {};
  for (const line of text.split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i === -1) continue;
    out[t.slice(0, i).trim()] = t.slice(i + 1).trim();
  }
  return out;
}

if (!existsSync(envPath)) {
  console.error("Missing .env.local — copy from .env.example");
  process.exit(1);
}

const env = parseEnv(readFileSync(envPath, "utf8"));
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const placeholders = new Set(["", "your-anon-key", "your_supabase_anon_key"]);

let ok = true;

if (!url || !url.startsWith("https://") || !url.includes(".supabase.co")) {
  console.error("NEXT_PUBLIC_SUPABASE_URL must be a valid Supabase project URL");
  ok = false;
} else {
  console.log("URL:", url);
}

if (!key || placeholders.has(key)) {
  console.error(
    "NEXT_PUBLIC_SUPABASE_ANON_KEY is still a placeholder.\n" +
      "  Dashboard → Project Settings → API → anon public key",
  );
  ok = false;
} else if (!key.startsWith("eyJ")) {
  console.warn("Anon key does not look like a JWT (expected eyJ...); double-check the key.");
  console.log("Key: set (" + key.length + " chars)");
} else {
  console.log("Anon key: set (" + key.length + " chars)");
}

if (!ok) {
  console.error("\nSee .env.example for the full Supabase dashboard checklist.");
  process.exit(1);
}

console.log("\nEnv looks configured. Run: npm run dev → http://localhost:3000/login");
