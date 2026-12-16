import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, "dist");
const RELEASE_BASE = path.join(ROOT, "release");
const PKG_DIR = path.join(RELEASE_BASE, "trading-os-workbench");

const REQUIRED_DIST = ["main.js", "styles.css", "manifest.json"];

for (const name of REQUIRED_DIST) {
  const full = path.join(DIST_DIR, name);
  if (!fs.existsSync(full)) {
    console.error(`[pack-release] 找不到建置產物：${full}，請先執行 npm run build`);
    process.exit(1);
  }
}

const manifest = JSON.parse(fs.readFileSync(path.join(DIST_DIR, "manifest.json"), "utf8"));
const version = manifest.version || "2.0.0";

// 清空舊的發佈目錄，確保絕對沒有殘留 data.json 或個人設定
if (fs.existsSync(PKG_DIR)) {
  fs.rmSync(PKG_DIR, { recursive: true, force: true });
}
fs.mkdirSync(PKG_DIR, { recursive: true });

for (const name of REQUIRED_DIST) {
  fs.copyFileSync(path.join(DIST_DIR, name), path.join(PKG_DIR, name));
}

const readmeSrc = path.join(ROOT, "README.md");
if (fs.existsSync(readmeSrc)) {
  fs.copyFileSync(readmeSrc, path.join(PKG_DIR, "README.md"));
}

// 安全自檢：嚴禁夾帶 data.json 或任何個人交易資料
const packedFiles = fs.readdirSync(PKG_DIR);
const forbidden = packedFiles.filter((f) => /data\.json|\.env|config\.json|node_modules/i.test(f));
if (forbidden.length > 0) {
  console.error(`[pack-release] 安全檢查失敗，偵測到敏感檔案：${forbidden.join(", ")}`);
  process.exit(2);
}

const zipPath = path.join(RELEASE_BASE, `trading-os-workbench-v${version}.zip`);
if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);

if (process.platform === "win32") {
  execFileSync(
    "powershell",
    [
      "-NoProfile",
      "-Command",
      `Compress-Archive -Path '${PKG_DIR.replace(/'/g, "''")}' -DestinationPath '${zipPath.replace(/'/g, "''")}' -Force`,
    ],
    { stdio: "inherit" }
  );
} else {
  execFileSync("zip", ["-r", zipPath, "trading-os-workbench"], { cwd: RELEASE_BASE, stdio: "inherit" });
}

const zipSize = fs.existsSync(zipPath) ? fs.statSync(zipPath).size : 0;
console.log(`[pack-release] 發佈包產出成功！`);
console.log(`  目錄：${PKG_DIR}`);
console.log(`  檔案：${packedFiles.join(", ")}`);
console.log(`  壓縮檔：${zipPath} (${(zipSize / 1024).toFixed(1)} KB)`);

const syncScript = path.join(ROOT, "scripts", "sync-gemini-status.mjs");
if (fs.existsSync(syncScript)) {
  execFileSync(process.execPath, [syncScript], { cwd: ROOT, stdio: "inherit" });
}
