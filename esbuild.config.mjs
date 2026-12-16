import esbuild from "esbuild";
import fs from "fs";
import path from "path";

const prod = process.argv[2] === "production";
const ROOT = process.cwd();
const VAULT_PLUGIN_DIR = "C:\\Trading Vault\\.obsidian\\plugins\\trading-os-workbench";
const DIST_DIR = path.join(ROOT, "dist");

function buildStyles() {
  const baseCss = fs.readFileSync(path.join(ROOT, "src", "styles", "base.css"), "utf8");
  const extraPath = path.join(ROOT, "src", "styles", "hearth-upgrade.css");
  const extraCss = fs.existsSync(extraPath) ? fs.readFileSync(extraPath, "utf8") : "";
  const combined = extraCss ? `${baseCss.trimEnd()}\n\n${extraCss}` : baseCss;
  fs.mkdirSync(DIST_DIR, { recursive: true });
  fs.writeFileSync(path.join(DIST_DIR, "styles.css"), combined, "utf8");
  if (fs.existsSync(VAULT_PLUGIN_DIR)) {
    fs.writeFileSync(path.join(VAULT_PLUGIN_DIR, "styles.css"), combined, "utf8");
  }
  console.log(`[styles] built styles.css (${combined.length.toLocaleString()} bytes)`);
}

function copyManifestAndSync() {
  const mf = path.join(ROOT, "manifest.json");
  if (fs.existsSync(mf)) {
    fs.copyFileSync(mf, path.join(DIST_DIR, "manifest.json"));
    if (fs.existsSync(VAULT_PLUGIN_DIR)) {
      fs.copyFileSync(mf, path.join(VAULT_PLUGIN_DIR, "manifest.json"));
    }
  }
  const builtMain = path.join(DIST_DIR, "main.js");
  if (fs.existsSync(builtMain) && fs.existsSync(VAULT_PLUGIN_DIR)) {
    fs.copyFileSync(builtMain, path.join(VAULT_PLUGIN_DIR, "main.js"));
    console.log(`[sync] synced main.js -> ${VAULT_PLUGIN_DIR}`);
  }
}

const ctx = await esbuild.context({
  entryPoints: [path.join(ROOT, "src", "main.ts")],
  bundle: true,
  external: [
    "obsidian",
    "electron",
    "@codemirror/autocomplete",
    "@codemirror/collab",
    "@codemirror/commands",
    "@codemirror/language",
    "@codemirror/lint",
    "@codemirror/search",
    "@codemirror/state",
    "@codemirror/view",
    "@lezer/common",
    "@lezer/highlight",
    "@lezer/lr",
  ],
  format: "cjs",
  target: "es2020",
  logLevel: "info",
  sourcemap: prod ? false : "inline",
  treeShaking: true,
  outfile: path.join(DIST_DIR, "main.js"),
  banner: {
    js: "/* Trading OS Workbench v2.0 — Built with TypeScript + esbuild (Hearth-inspired Modular Architecture) */",
  },
});

if (prod) {
  await ctx.rebuild();
  buildStyles();
  copyManifestAndSync();
  await ctx.dispose();
} else {
  await ctx.watch();
  buildStyles();
  copyManifestAndSync();
}
