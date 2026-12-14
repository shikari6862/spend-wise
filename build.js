/* ==========================================================================
   SpendWise — Zero-Dependency Production Build Script for Vercel
   Reads SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY from environment variables
   (or local .env) and outputs static assets into ./dist
   ========================================================================== */

"use strict";

const fs = require("fs");
const path = require("path");

const ROOT_DIR = __dirname;
const DIST_DIR = path.join(ROOT_DIR, "dist");
const STATIC_FILES = ["index.html", "style.css", "script.js"];

function loadDotEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let value = line.slice(eqIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

loadDotEnv(path.join(ROOT_DIR, ".env"));
loadDotEnv(path.join(ROOT_DIR, ".env.local"));

const rawUrl = (
  process.env.SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  ""
).trim();

const rawKey = (
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  ""
).trim();

if (rawKey.startsWith("sb_secret_") || rawKey.toLowerCase().includes("service_role")) {
  console.error(
    "ERROR: Secret / service_role Supabase key detected in environment variables. Only use SUPABASE_PUBLISHABLE_KEY (or anon key) for the browser frontend."
  );
  process.exit(1);
}

fs.rmSync(DIST_DIR, { recursive: true, force: true });
fs.mkdirSync(DIST_DIR, { recursive: true });

for (const file of STATIC_FILES) {
  fs.copyFileSync(path.join(ROOT_DIR, file), path.join(DIST_DIR, file));
}

const localConfigPath = path.join(ROOT_DIR, "supabase-config.js");

if (rawUrl && rawKey) {
  const cleanUrl = rawUrl.replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "");
  if (!cleanUrl.startsWith("https://")) {
    console.error("ERROR: SUPABASE_URL must start with https://");
    process.exit(1);
  }

  const generatedConfig = `/* Generated at build time from environment variables */
(function initSupabaseConfig(global) {
  "use strict";

  const SUPABASE_URL = ${JSON.stringify(cleanUrl)};
  const SUPABASE_PUBLISHABLE_KEY = ${JSON.stringify(rawKey)};

  const SUPABASE_SCHEMA = {
    table: "transactions",
    columns: {
      id: "id",
      userId: "user_id",
      title: "title",
      amount: "amount",
      type: "type",
      category: "category",
      date: "transaction_date",
      createdAt: "created_at",
    },
  };

  if (!global.supabase || typeof global.supabase.createClient !== "function") {
    console.error("Supabase JS library not found.");
    global.spendwiseSupabase = null;
    global.SPENDWISE_SUPABASE_SCHEMA = SUPABASE_SCHEMA;
    return;
  }

  const client = global.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });

  global.spendwiseSupabase = client;
  global.SPENDWISE_SUPABASE_SCHEMA = SUPABASE_SCHEMA;
})(window);
`;
  fs.writeFileSync(path.join(DIST_DIR, "supabase-config.js"), generatedConfig, "utf8");
  console.log("Build complete: generated dist/supabase-config.js from environment variables.");
} else if (!process.env.VERCEL && !process.env.CI && fs.existsSync(localConfigPath)) {
  fs.copyFileSync(localConfigPath, path.join(DIST_DIR, "supabase-config.js"));
  console.log("Build complete: copied local supabase-config.js into dist/.");
} else {
  console.error(
    "ERROR: Missing SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY environment variables."
  );
  process.exit(1);
}
