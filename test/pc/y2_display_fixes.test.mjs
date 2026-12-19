/**
 * Display fixes after Y2 batch 1: people-list filter wording, and PHQ-9/GAD-7
 * result rows when the optional level field was left blank.
 * Read-only: every non-GET request to Supabase other than login and known read-only RPCs is blocked.
 * Run: NODE_PATH=/path/to/dir-with-playwright-core node test/pc/y2_display_fixes.test.mjs
 */
import http from "http";
import fs from "fs";
import path from "path";
import { createRequire } from "module";
import { fileURLToPath } from "url";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE || "playwright-core");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const shots = process.env.Y2_FIX_SHOTS || path.join(root, "tmp", "y2-display-fixes");
fs.mkdirSync(shots, { recursive: true });
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png" };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent((req.url || "/").split("?")[0]);
  let f = path.join(root, u === "/" ? "index.html" : u);
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  if (!fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: "zh-CN" });
page.setDefaultTimeout(25000);
const READ_RPC = /^(yz_care_bundle|yz_health_hologram|yz_health_by_pillar|yz_dose_slots|yz_aide_today|yz_signatures_for|yz_consent_rights|yz_corrections_for|yz_family_circle|yz_relative_view|yz_all_houses|yz_webteam_invite_get|yz_author_names|yz_referrals_for|yz_resolve_person|yz_staff_directory|yz_pending_orgs|yz_risk_alerts|yz_care_inbox|yz_my_.*|yz_.*_(get|list|view|bundle|read))$/;
const blocked = [];
await page.route("**/*supabase.co/**", async (route) => {
  const req = route.request(); const m = req.method(); const url = req.url();
  if (["GET", "HEAD", "OPTIONS"].includes(m) || url.includes("/auth/v1/")) return route.continue();
  if (url.includes("/rpc/")) {
    const fn = url.split("/rpc/")[1].split("?")[0];
    if (READ_RPC.test(fn)) return route.continue();
    blocked.push(m + " rpc " + fn);
  } else blocked.push(m + " " + url.split(".co")[1]);
  return route.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ message: "blocked_write_in_test" }) });
});
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail || "" });
  console.log((ok ? "PASS " : "FAIL ") + name + (detail ? " — " + detail : ""));
}
async function settle() {
  await page.waitForFunction(() => { const a = document.getElementById("app"); if (!a || !window.S || !S.ready) return false; const t = a.innerText || ""; return t.indexOf("正在读取") < 0 && t.indexOf("正在登录") < 0; }, null, { timeout: 25000 }).catch(() => {});
  await page.waitForTimeout(700);
}
async function go(h) { await page.evaluate((h) => { if (location.hash === h) render(); else location.hash = h; }, h); await settle(); }
async function login(n) {
  await page.goto(base + "/test/pc/index.html#/enter", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.reload({ waitUntil: "domcontentloaded" });
  await settle();
  await page.click('[data-act="tap"][data-login="' + n + '"]');
  await settle();
}
const text = async () => page.locator("#app").innerText();
const shot = (n) => page.screenshot({ path: path.join(shots, n + ".png"), fullPage: true });
const SUN = "4a000003-0000-4000-8000-000000000001";
const ALERTS = ["马上提醒：医师和院长", "当天交给护士", "未达到提醒分界"];

await login("manager");
await go("#/h/INS-0004");
const home = await text();
const endedBtn = await page.locator('[data-act="people-filter"][data-show="ended"]').innerText();
check("filter button says 已结束或不在服务（n）", /^已结束或不在服务（\d+）$/.test(endedBtn.trim()), endedBtn);
check("old filter label 已结束（n） is gone", !/已结束（\d+）/.test(home), home.slice(0, 240));
check("default note points to the new filter label", home.includes("要看已结束或不在服务的人，点「已结束或不在服务」。"));
await shot("filter_serving_yizhan");
await page.click('[data-act="people-filter"][data-show="ended"]');
await settle();
const endedHome = await text();
check("ended list note still says 已结束服务或不在服务", endedHome.includes("现在看的是已结束服务或不在服务的人。"));
if (!(await page.locator('#app a.big[href*="/p/"]').count())) {
  check("empty ended list uses 没有已结束或不在服务的人。", endedHome.includes("没有已结束或不在服务的人。"));
} else {
  check("ended list is not empty on 驿站 sample data", true);
}
await shot("filter_ended_yizhan");

await login("nurse");
const synth = await page.evaluate(() => ({
  gad15: openScaleAlertText("gad7", 15, {}),
  gad16: openScaleAlertText("gad7", 16, {}),
  gad14: openScaleAlertText("gad7", 14, {}),
  gad10: openScaleAlertText("gad7", 10, {}),
  gad9: openScaleAlertText("gad7", 9, {}),
  phq20: openScaleAlertText("phq9", 20, { item9: "0" }),
  phq19: openScaleAlertText("phq9", 19, { item9: "0" }),
  phq10: openScaleAlertText("phq9", 10, { item9: "0" }),
  phq9low: openScaleAlertText("phq9", 8, { item9: "0" }),
  phqItem9: openScaleAlertText("phq9", 8, { item9: "1" }),
  keepSaved: assessResultLevelText({ tool_code: "phq9", score: 8, level: "示例", answers: { item9: "1" } }),
  blankUsesAlert: assessResultLevelText({ tool_code: "gad7", score: 16, level: "", answers: {} }),
  spaceUsesAlert: assessResultLevelText({ tool_code: "phq9", score: 12, level: "  ", answers: { item9: "0" } }),
  barthelUnchanged: assessResultLevelText({ tool_code: "barthel", score: 90, level: "", answers: {} }),
  noNewBands: ["轻度", "中度", "重度"].every((w) => openScaleAlertText("phq9", 12, { item9: "0" }).indexOf(w) < 0)
}));
check("GAD-7 15 or more is 马上提醒：医师和院长", synth.gad15 === "马上提醒：医师和院长" && synth.gad16 === "马上提醒：医师和院长", JSON.stringify(synth));
check("GAD-7 10–14 is 当天交给护士", synth.gad10 === "当天交给护士" && synth.gad14 === "当天交给护士");
check("GAD-7 below 10 is 未达到提醒分界", synth.gad9 === "未达到提醒分界");
check("PHQ-9 20 or more is 马上提醒：医师和院长", synth.phq20 === "马上提醒：医师和院长");
check("PHQ-9 10–19 is 当天交给护士", synth.phq10 === "当天交给护士" && synth.phq19 === "当天交给护士");
check("PHQ-9 below 10 with item 9 = 0 is 未达到提醒分界", synth.phq9low === "未达到提醒分界");
check("PHQ-9 item 9 above 0 is 马上提醒：医师和院长 even if total is 8", synth.phqItem9 === "马上提醒：医师和院长");
check("a saved level is kept", synth.keepSaved === "示例");
check("a blank GAD-7 level uses the alert wording", synth.blankUsesAlert === "马上提醒：医师和院长");
check("a blank PHQ-9 level uses the alert wording", synth.spaceUsesAlert === "当天交给护士");
check("other open scales keep a blank level as blank", synth.barthelUnchanged === "");
check("alert wording does not add 轻度/中度/重度", synth.noNewBands);

await go("#/h/INS-0004/assess/" + SUN);
const sunText = await text();
const sunHtml = await page.locator("#app").innerHTML();
await shot("sun_assess_phq_gad");
check("孙奶奶 assessment page has no blank PHQ-9/GAD-7 level between dots", !/PHQ-9[^<\n]*·\s*·/.test(sunText) && !/GAD-7[^<\n]*·\s*·/.test(sunText) && sunHtml.indexOf("·  ·") < 0, sunText.slice(0, 500));

const live = await page.evaluate(async (sun) => {
  const tools = await rows("yz_assessment_tools", { select: "code,name_zh,licence_kind" });
  const byCode = {};
  tools.forEach((t) => { byCode[t.code] = t; });
  const found = [];
  const sites = ["INS-0004", "INS-0002", "INS-0003"];
  for (const site of sites) {
    const pack = await loadSite(site);
    for (const p of pack.people || []) {
      const rowsFor = await rows("yz_assessment_results", { select: "tool_code,score,level,answers,assessed_on", eq: [["person_id", p.id], ["site_id", site]], nulls: ["deleted_at"] });
      rowsFor.filter((r) => r.tool_code === "phq9" || r.tool_code === "gad7" || r.tool_code === "morse" || r.tool_code === "psqi").forEach((r) => {
        found.push({ site, person_id: p.id, name: p.display_name, tool: (byCode[r.tool_code] && byCode[r.tool_code].name_zh) || r.tool_code, ...r });
      });
    }
  }
  return found;
}, SUN);

const openRows = live.filter((r) => r.tool_code === "phq9" || r.tool_code === "gad7");
check("sample PHQ-9 or GAD-7 rows exist", openRows.length > 0, JSON.stringify(openRows.slice(0, 6)));
const blankOpen = openRows.filter((r) => !String(r.level || "").trim());
check("at least one sample PHQ-9/GAD-7 row has a blank saved level", blankOpen.length > 0, JSON.stringify(blankOpen.slice(0, 6)));

for (const row of blankOpen.slice(0, 8)) {
  await go("#/h/" + row.site + "/assess/" + row.person_id);
  const t = await text();
  const expected = await page.evaluate((r) => assessResultLevelText(r), row);
  const line = t.split("\n").filter((l) => l.indexOf(row.tool) >= 0).join(" | ");
  check(row.name + " " + row.tool + " blank level shows " + expected, ALERTS.indexOf(expected) >= 0 && line.indexOf(expected) >= 0 && line.indexOf(String(row.score)) >= 0 && !/·\s*·/.test(line), line || t.slice(0, 300));
  check(row.name + " " + row.tool + " still shows the open-scale score", t.indexOf(String(row.score)) >= 0);
}

const savedOpen = openRows.filter((r) => String(r.level || "").trim());
for (const row of savedOpen.slice(0, 4)) {
  await go("#/h/" + row.site + "/assess/" + row.person_id);
  const t = await text();
  check(row.name + " " + row.tool + " keeps saved level 「" + row.level + "」", t.indexOf(row.level) >= 0, t.slice(0, 300));
}

const licensed = live.filter((r) => r.tool_code === "morse" || r.tool_code === "psqi");
if (licensed[0]) {
  await go("#/h/" + licensed[0].site + "/assess/" + licensed[0].person_id);
  const t = await text();
  const html = await page.locator("#app").innerHTML();
  check("licensed scale still hides the raw score", t.indexOf("原始分需授权") >= 0 && t.indexOf("需授权") >= 0, t.slice(0, 400));
  if (licensed[0].score != null) check("licensed scale HTML does not print the raw score", html.indexOf("· " + licensed[0].score) < 0 && html.indexOf(">" + licensed[0].score + "<") < 0);
} else {
  console.log("NOTE  no Morse/PSQI assessment row found for the nurse sample houses.");
}

const fails = results.filter((r) => !r.ok);
console.log("\nTOTAL " + results.length + ", PASS " + (results.length - fails.length) + ", FAIL " + fails.length);
console.log("BLOCKED (writes stopped in browser): " + JSON.stringify(blocked));
fs.writeFileSync(path.join(shots, "results.json"), JSON.stringify({ results, blocked, live: openRows }, null, 1));
await browser.close();
server.close();
process.exit(fails.length ? 1 : 0);
