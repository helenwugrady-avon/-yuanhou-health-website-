/**
 * Y1 B12 / B13. Serves this repo and signs in with the one-tap sample accounts.
 * Does not insert, update, or delete any row. A save attempt is aborted before it leaves the browser.
 *
 * Run from anywhere:
 *   NODE_PATH=/path/to/dir-containing-playwright-core node test/pc/y1_b12_b13.test.mjs
 * Optional:
 *   PLAYWRIGHT_CORE=playwright-core   (or an absolute path to that package)
 *   CHROME_PATH=/usr/bin/google-chrome (else the first installed Chrome/Chromium on PATH-like defaults)
 *   Y1_SHOTS=tmp/y1-shots              (default: <repo>/tmp/y1-shots)
 */
import http from "http";
import fs from "fs";
import path from "path";
import { createRequire } from "module";
import { fileURLToPath } from "url";

const require = createRequire(import.meta.url);
function loadChromium() {
  const spec = process.env.PLAYWRIGHT_CORE || "playwright-core";
  try { return require(spec).chromium; }
  catch (err) {
    throw new Error("Cannot load playwright-core (" + spec + "). Install it and set NODE_PATH to the directory that contains it, or set PLAYWRIGHT_CORE. " + err.message);
  }
}
const chromium = loadChromium();

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const shots = process.env.Y1_SHOTS ? path.resolve(process.env.Y1_SHOTS) : path.join(root, "tmp", "y1-shots");
fs.mkdirSync(shots, { recursive: true });

function chromePath() {
  const fromEnv = process.env.CHROME_PATH || process.env.GOOGLE_CHROME_BIN;
  if (fromEnv) return fromEnv;
  const candidates = ["/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser"];
  return candidates.find((p) => fs.existsSync(p));
}

function serve(dir) {
  const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".sql": "text/plain", ".png": "image/png" };
  return http.createServer((req, res) => {
    const url = decodeURIComponent((req.url || "/").split("?")[0]);
    let file = path.join(dir, url === "/" ? "index.html" : url);
    if (!file.startsWith(dir)) { res.writeHead(403); res.end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!fs.existsSync(file)) { res.writeHead(404); res.end("missing"); return; }
    res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
}

const server = serve(root);
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = "http://127.0.0.1:" + server.address().port;
const fails = [];
function check(name, ok, detail) {
  if (!ok) fails.push(name + (detail ? " — " + detail : ""));
  console.log((ok ? "PASS " : "FAIL ") + name + (detail && !ok ? " — " + detail : ""));
}

const sqlPath = path.join(root, "supabase/migrations/20261219000000_yz_assess_roles_licence_display_y1.sql");
const sql = fs.readFileSync(sqlPath, "utf8");
check("migration file says it is not applied", sql.startsWith("-- 未应用 / NOT APPLIED."));
check("migration locks assess to nurse and assessor", sql.includes("when p = 'assess' then coalesce(r in ('nurse', 'assessor'), false)"));
check("migration raises assess_nurse_or_assessor_only", sql.includes("assess_nurse_or_assessor_only"));
check("migration masks hologram, pillar and relative view", sql.includes("yz_health_hologram") && sql.includes("yz_health_by_pillar") && sql.includes("yz_relative_view"));
check("migration does not drop licence_guard", !/drop function[^;]*licence_guard/i.test(sql));
check("migration role check skips non-result updates", sql.includes("new.score is distinct from old.score") && sql.includes("new.level is distinct from old.level") && sql.includes("new.tool_code is distinct from old.tool_code") && sql.includes("new.answers is distinct from old.answers") && sql.includes("if not result_changed then"));
check("migration does not lock every assessment update to nurse or assessor", !/for update\s+to authenticated\s+using \(yz_private\.my_role_at/.test(sql));
check("migration masks direct table reads behind a barrier view", sql.includes("security_barrier = true") && sql.includes("security_invoker = true") && sql.includes("set schema yz_private") && sql.includes("array['score', 'level', 'answers']") && sql.includes("array['value']"));
console.log("NOTE  lead/站长/院长 assess switches are locked in this SQL file only. The file is not applied to the database.");

const launch = { headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] };
const chrome = chromePath();
if (chrome) launch.executablePath = chrome;
const browser = await chromium.launch(launch);

async function settle(page) {
  await page.waitForFunction(() => {
    const app = document.getElementById("app");
    if (!app || !window.S || !S.ready) return false;
    const t = app.innerText || "";
    return t.indexOf("正在读取") < 0 && t.indexOf("正在登录") < 0;
  }, null, { timeout: 25000 });
}
async function go(page, hash) {
  await page.evaluate((h) => {
    if (location.hash === h) {
      if (window.render) render();
    } else location.hash = h;
  }, hash);
  await settle(page);
}
async function login(page, name) {
  await page.goto(base + "/test/pc/index.html#/enter", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.reload({ waitUntil: "domcontentloaded" });
  await settle(page);
  await page.click('[data-act="tap"][data-login="' + name + '"]');
  await settle(page);
}
async function text(page) {
  return page.locator("#app").innerText();
}
function personIdFrom(href) {
  const m = /\/p\/([^/?#]+)/.exec(href || "");
  return m ? m[1] : "";
}

const blocked = [
  ["director", "院长"],
  ["manager", "站长或小院负责人"],
  ["clerk", "前台"],
  ["care_aide", "护工"]
];

async function runViewport(width, height, tag) {
  const page = await browser.newPage({ viewport: { width: width, height: height }, locale: "zh-CN" });
  page.setDefaultTimeout(25000);

  for (const pair of blocked) {
    const loginName = pair[0];
    const label = pair[1];
    await login(page, loginName);
    const roles = await page.evaluate(() => (S.roles || []).map((r) => ({ site: r.site_id, role: r.house_role })));
    check(tag + " " + label + " has a house role", roles.length > 0, JSON.stringify(roles));
    const sites = [];
    roles.forEach((r) => { if (sites.indexOf(r.site) < 0 && r.site !== "INS-0005") sites.push(r.site); });
    for (const site of sites) {
      const allowed = await page.evaluate((site) => {
        const before = perm(site, "assess");
        S.settings = (S.settings || []).filter((s) => !(s.site_id === site && s.perm === "assess"));
        S.settings.push({ site_id: site, perm: "assess", allowed: true });
        const after = perm(site, "assess");
        S.settings = S.settings.filter((s) => !(s.site_id === site && s.perm === "assess" && s.allowed === true && !s.user_id));
        return { before: before, after: after, role: (roleRow(site) || {}).house_role || "" };
      }, site);
      check(tag + " " + label + " " + site + " assess stays off even if settings say on", allowed.before === false && allowed.after === false, JSON.stringify(allowed));
      await go(page, "#/h/" + site + "/people");
      const href = await page.evaluate(() => {
        const a = document.querySelector('#app a[href*="/p/"]');
        return a ? a.getAttribute("href") : "";
      });
      const id = personIdFrom(href);
      if (!id) {
        check(tag + " " + label + " " + site + " person page has no 做一次评估", (await text(page)).indexOf("做一次评估") < 0);
        continue;
      }
      await go(page, href);
      const personText = await text(page);
      check(tag + " " + label + " " + site + " person page has no 做一次评估", personText.indexOf("做一次评估") < 0, personText.slice(0, 180));
      if (tag === "phone" && loginName === "director") await page.screenshot({ path: path.join(shots, "y1-director-person.png") });
      await go(page, "#/h/" + site + "/assess/" + id);
      const assessText = await text(page);
      const saveCount = await page.locator('[data-act="assess-save"]').count();
      const boxCount = await page.locator('input[name="tool"]').count();
      check(tag + " " + label + " " + site + " assess page is read-only", assessText.indexOf("评估由康护评估师和护士录入") >= 0 && saveCount === 0 && boxCount === 0, "save=" + saveCount + " box=" + boxCount);
      if (tag === "phone" && loginName === "director") await page.screenshot({ path: path.join(shots, "y1-director-assess-readonly.png") });
    }
  }

  await login(page, "nurse");
  const nurseSites = await page.evaluate(() => (S.roles || []).filter((r) => r.house_role === "nurse").map((r) => r.site_id));
  check(tag + " nurse can assess", await page.evaluate((site) => perm(site, "assess") === true && assessRole(site) === true, nurseSites[0]));
  await go(page, "#/h/" + nurseSites[0] + "/people");
  const nurseHref = await page.evaluate(() => {
    const a = document.querySelector('#app a[href*="/p/"]');
    return a ? a.getAttribute("href") : "";
  });
  const nursePerson = personIdFrom(nurseHref);
  await go(page, nurseHref);
  check(tag + " nurse person page has 做一次评估", (await text(page)).indexOf("做一次评估") >= 0);
  await go(page, "#/h/" + nurseSites[0] + "/assess/" + nursePerson);
  const nurseTools = await page.evaluate(() => Array.from(document.querySelectorAll('input[name="tool"]')).map((n) => n.value));
  check(tag + " nurse can open PHQ-9", nurseTools.indexOf("phq9") >= 0, nurseTools.join(","));
  check(tag + " nurse can open GAD-7", nurseTools.indexOf("gad7") >= 0, nurseTools.join(","));
  check(tag + " nurse can open Barthel", nurseTools.indexOf("barthel") >= 0, nurseTools.join(","));
  check(tag + " nurse still has a PSQI entry box", nurseTools.indexOf("psqi") >= 0, nurseTools.join(","));
  check(tag + " nurse form has a save button", await page.locator('[data-act="assess-save"]').count() === 1);
  if (tag === "desktop") {
    await page.locator('input[name="tool"][value="phq9"]').scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(shots, "y1-nurse-assess-form.png") });
  }

  const posts = [];
  await page.route("**/yz_assessment_results*", async (route) => {
    if (route.request().method() === "POST") {
      posts.push(route.request().postData() || "");
      await route.abort();
      return;
    }
    await route.continue();
  });
  await page.locator('input[name="tool"][value="barthel"]').check();
  await page.fill("#sc-barthel", "80");
  await page.fill("#lv-barthel", "示例");
  await page.click('[data-act="assess-save"]');
  await page.waitForTimeout(800);
  const afterBarthel = await text(page);
  check(tag + " nurse Barthel entry is not blocked by the role rule", posts.some((p) => p.indexOf("barthel") >= 0) && afterBarthel.indexOf("评估由康护评估师和护士录入") < 0, posts.join(" | ").slice(0, 240));
  posts.length = 0;
  await go(page, "#/h/" + nurseSites[0] + "/assess/" + nursePerson);
  await page.locator('input[name="tool"][value="phq9"]').check();
  await page.fill("#sc-phq9", "4");
  await page.selectOption("#i9-phq9", "0");
  await page.fill("#lv-phq9", "示例");
  await page.click('[data-act="assess-save"]');
  await page.waitForTimeout(800);
  const afterPhq = await text(page);
  check(tag + " nurse PHQ-9 entry is not blocked by the role rule", posts.some((p) => p.indexOf("phq9") >= 0 && p.indexOf("item9") >= 0) && afterPhq.indexOf("评估由康护评估师和护士录入") < 0, posts.join(" | ").slice(0, 300));
  posts.length = 0;
  await go(page, "#/h/" + nurseSites[0] + "/assess/" + nursePerson);
  await page.locator('input[name="tool"][value="gad7"]').check();
  await page.fill("#sc-gad7", "3");
  await page.fill("#lv-gad7", "示例");
  await page.click('[data-act="assess-save"]');
  await page.waitForTimeout(800);
  const afterGad = await text(page);
  check(tag + " nurse GAD-7 entry is not blocked by the role rule", posts.some((p) => p.indexOf("gad7") >= 0) && afterGad.indexOf("评估由康护评估师和护士录入") < 0, posts.join(" | ").slice(0, 300));
  await page.unroute("**/yz_assessment_results*");

  await login(page, "counselor");
  const assessorSites = await page.evaluate(() => (S.roles || []).filter((r) => r.house_role === "assessor").map((r) => r.site_id));
  check(tag + " 康护评估师 has an assessor role", assessorSites.length > 0, JSON.stringify(await page.evaluate(() => S.roles)));
  if (assessorSites[0]) {
    check(tag + " 康护评估师 can assess", await page.evaluate((site) => perm(site, "assess") === true, assessorSites[0]));
    await go(page, "#/h/" + assessorSites[0] + "/people");
    const href = await page.evaluate(() => {
      const a = document.querySelector('#app a[href*="/p/"]');
      return a ? a.getAttribute("href") : "";
    });
    if (href) {
      await go(page, href);
      check(tag + " 康护评估师 person page has 做一次评估", (await text(page)).indexOf("做一次评估") >= 0);
    }
  }

  if (tag === "phone") {
    await login(page, "manager");
    const leadSite = await page.evaluate(() => {
      const row = (S.roles || []).filter((r) => r.house_role === "zhanzhang")[0];
      return row ? row.site_id : "";
    });
    check("phone 站长 site", !!leadSite, leadSite);
    if (leadSite) {
      await go(page, "#/h/" + leadSite + "/access");
      const aideLock = await page.evaluate(() => {
        const cards = Array.from(document.querySelectorAll("#app .card"));
        const hit = cards.filter((c) => c.innerText.indexOf("护工") >= 0).map((c) => c.innerText);
        return hit.join("\n");
      });
      check("phone 站长 sees 护工 做评估 locked", aideLock.indexOf("护工") >= 0 && aideLock.indexOf("锁") >= 0 && aideLock.indexOf("做评估") >= 0, aideLock.slice(0, 400));
      await page.evaluate(() => {
        const cards = Array.from(document.querySelectorAll("#app .card"));
        const aide = cards.filter((c) => c.innerText.indexOf("护工") >= 0 && c.innerText.indexOf("做评估") >= 0)[0];
        if (aide) aide.scrollIntoView();
      });
      await page.screenshot({ path: path.join(shots, "y1-aide-assess-lock.png") });
    }
  }

  await page.close();
}

await runViewport(390, 844, "phone");
await runViewport(1280, 800, "desktop");

const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, locale: "zh-CN" });
page.setDefaultTimeout(25000);
await login(page, "nurse");
const found = await page.evaluate(async () => {
  const tools = await rows("yz_assessment_tools", { select: "code,name_zh,licence_kind,citation" });
  const results = await sb.from("yz_assessment_results").select("person_id,site_id,tool_code,score,level").is("deleted_at", null);
  const health = await sb.from("yz_health_records").select("person_id,site_id,item_code,value").is("deleted_at", null).in("item_code", ["morse", "mmse", "mna_sf", "ad8", "lawton_iadl", "psqi", "barthel", "minicog", "gbt42195"]);
  return {
    tools: tools,
    results: results.error ? { error: results.error.message } : results.data,
    health: health.error ? { error: health.error.message } : health.data
  };
});
const toolBy = {};
(found.tools || []).forEach((t) => { toolBy[t.code] = t; });
check("Morse is needs_licence in the catalogue the page can read", toolBy.morse && toolBy.morse.licence_kind === "needs_licence", JSON.stringify(toolBy.morse || null));
check("Mini-Cog is free in the catalogue", toolBy.minicog && (toolBy.minicog.licence_kind === "free" || toolBy.minicog.licence_kind === "free_cite"), JSON.stringify(toolBy.minicog || null));
check("Barthel is not needs_licence", toolBy.barthel && toolBy.barthel.licence_kind !== "needs_licence" && toolBy.barthel.licence_kind !== "confirm", JSON.stringify(toolBy.barthel || null));
check("PSQI is needs_licence", toolBy.psqi && toolBy.psqi.licence_kind === "needs_licence", JSON.stringify(toolBy.psqi || null));
check("GB/T 42195 stays needs_licence but is left visible by the page rule", toolBy.gbt42195 && toolBy.gbt42195.licence_kind === "needs_licence", JSON.stringify(toolBy.gbt42195 || null));

const resultRows = Array.isArray(found.results) ? found.results : [];
const morse = resultRows.filter((r) => r.tool_code === "morse");
console.log("NOTE  morse result rows visible to 护士:", JSON.stringify(morse));
console.log("NOTE  health rows:", JSON.stringify(found.health));
const sample = morse[0];
check("sample Morse result exists for the nurse", !!sample, JSON.stringify(found.results).slice(0, 300));

if (sample) {
  await go(page, "#/h/" + sample.site_id + "/assess/" + sample.person_id);
  const assessHtml = await page.locator("#app").innerHTML();
  const assessText = await text(page);
  check("Morse result shows the level and hides the score", assessText.indexOf("Morse") >= 0 && assessText.indexOf("需授权") >= 0 && assessText.indexOf("原始分需授权") >= 0 && assessText.indexOf("中风险") >= 0 && assessText.indexOf("需授权，授权前不显示结果") < 0 && !/(^|[^0-9])45([^0-9]|$)/.test(assessText.replace(/1945/g, "")), assessText.slice(0, 500));
  check("Morse row does not print the score in HTML", assessHtml.indexOf(">45<") < 0 && assessHtml.indexOf("· 45") < 0);
  const freeCodes = resultRows.filter((r) => r.person_id === sample.person_id && r.site_id === sample.site_id && (r.tool_code === "barthel" || r.tool_code === "minicog"));
  freeCodes.forEach((r) => {
    const name = (toolBy[r.tool_code] && toolBy[r.tool_code].name_zh) || r.tool_code;
    const shown = r.score == null ? true : assessText.indexOf(String(r.score)) >= 0;
    check("free scale still shows its score: " + r.tool_code, shown && assessText.indexOf(name) >= 0, name + " score " + r.score);
  });
  if (!freeCodes.length) {
    const anyFree = resultRows.filter((r) => r.tool_code === "barthel" || r.tool_code === "minicog");
    console.log("NOTE  Barthel/Mini-Cog rows on other people:", JSON.stringify(anyFree));
    if (anyFree[0]) {
      await go(page, "#/h/" + anyFree[0].site_id + "/assess/" + anyFree[0].person_id);
      const t2 = await text(page);
      const name = (toolBy[anyFree[0].tool_code] && toolBy[anyFree[0].tool_code].name_zh) || anyFree[0].tool_code;
      check("free scale still shows its score on its own page", t2.indexOf(name) >= 0 && (anyFree[0].score == null || t2.indexOf(String(anyFree[0].score)) >= 0), t2.slice(0, 400));
    }
  }
  await page.screenshot({ path: path.join(shots, "y1-morse-assess-hidden.png") });

  await go(page, "#/h/" + sample.site_id + "/p/" + sample.person_id + "/health");
  const shape = await page.evaluate(async (id) => {
    await loadLicenceMaps();
    const holo = await rpc("yz_health_hologram", { person: id });
    const pillars = await rpc("yz_health_by_pillar", { person: id });
    function keysOf(list) {
      return (list || []).slice(0, 8).map((it) => ({
        keys: Object.keys(it || {}),
        name: it && it.name,
        code: it && (it.item_code || it.code || it.tool_code),
        locked: healthRecordLocked(it),
        has45: JSON.stringify(it).indexOf("45") >= 0
      }));
    }
    const sys = [];
    const shown = [];
    ((holo && holo.systems) || []).forEach((s) => {
      (s.items || []).forEach((it) => {
        const row = { system: s.system, name: it.name, value: it.value, locked: healthRecordLocked(it) };
        if ((it.name || "").indexOf("Morse") >= 0 || (it.name || "").indexOf("Mini") >= 0 || (it.name || "").indexOf("42195") >= 0 || it.value === "78" || it.value === "4") shown.push(row);
        if ((it.name || "").indexOf("Morse") >= 0 || healthRecordLocked(it)) sys.push({ system: s.system, item: { name: it.name, value: it.value }, locked: healthRecordLocked(it) });
      });
    });
    const pil = [];
    ((pillars && pillars.pillars) || []).forEach((p) => {
      (p.records || []).forEach((it) => {
        if ((it.name || "").indexOf("Morse") >= 0 || healthRecordLocked(it)) pil.push({ pillar: p.pillar, name: it.name, locked: healthRecordLocked(it) });
      });
    });
    return { sampleItems: keysOf(((holo && holo.systems) || [])[0] && ((holo.systems[0].items) || [])), morseSys: sys, morsePil: pil, shown: shown };
  }, sample.person_id);
  console.log("NOTE  hologram Morse items:", JSON.stringify(shape).slice(0, 1500));
  for (const hit of (shape.morseSys || [])) {
    await go(page, "#/h/" + sample.site_id + "/p/" + sample.person_id + "/health/sys/" + encodeURIComponent(hit.system));
    const sysText = await text(page);
    check("health system hides Morse 45", sysText.indexOf("45") < 0 || sysText.indexOf("1945") >= 0 && sysText.replace(/1945/g, "").indexOf("45") < 0, sysText.slice(0, 400));
    check("health system shows the Morse risk level", sysText.indexOf("仅记录") >= 0 || sysText.indexOf("中风险") >= 0 || sysText.indexOf("暂无等级") >= 0, sysText.slice(0, 400));
    check("health system shows 原始分需授权", sysText.indexOf("需授权") >= 0 && sysText.indexOf("原始分需授权") >= 0 && sysText.indexOf("需授权，授权前不显示结果") < 0);
  }
  for (const hit of (shape.morsePil || [])) {
    await go(page, "#/h/" + sample.site_id + "/p/" + sample.person_id + "/health/pillar/" + encodeURIComponent(hit.pillar));
    const pilText = await text(page);
    check("health pillar hides Morse 45", pilText.replace(/1945/g, "").indexOf("45") < 0, pilText.slice(0, 400));
    check("health pillar shows the Morse risk level", pilText.indexOf("仅记录") >= 0 || pilText.indexOf("中风险") >= 0 || pilText.indexOf("暂无等级") >= 0, pilText.slice(0, 400));
    check("health pillar shows 原始分需授权", pilText.indexOf("原始分需授权") >= 0 && pilText.indexOf("需授权，授权前不显示结果") < 0);
  }
  if ((shape.morseSys || []).length || (shape.morsePil || []).length) {
    await page.screenshot({ path: path.join(shots, "y1-morse-health-hidden.png") });
  }
  const gbtHit = (shape.shown || []).filter((r) => !r.locked && ((r.name || "").indexOf("42195") >= 0 || (r.name || "").indexOf("GB/T") >= 0 || r.value === "78"))[0];
  const miniHit = (shape.shown || []).filter((r) => (r.name || "").indexOf("Mini") >= 0)[0];
  check("GB/T 42195 health item is not locked", !!gbtHit && gbtHit.locked === false, JSON.stringify(shape.shown));
  if (gbtHit) {
    await go(page, "#/h/" + sample.site_id + "/p/" + sample.person_id + "/health/sys/" + encodeURIComponent(gbtHit.system));
    const gbtText = await text(page);
    check("GB/T 42195 result stays visible", gbtText.indexOf(String(gbtHit.value)) >= 0, gbtText.slice(0, 300));
  }
  if (miniHit) {
    check("Mini-Cog health item is not locked", miniHit.locked === false, JSON.stringify(miniHit));
    await go(page, "#/h/" + sample.site_id + "/p/" + sample.person_id + "/health/sys/" + encodeURIComponent(miniHit.system));
    const miniText = await text(page);
    check("Mini-Cog result stays visible", miniText.indexOf(String(miniHit.value)) >= 0, miniText.slice(0, 300));
  } else {
    console.log("NOTE  this person has no Mini-Cog health item. Mini-Cog is free in the catalogue, so the page does not hide it.");
  }
}

const morseName = (toolBy.morse && toolBy.morse.name_zh) || "Morse 跌倒风险";
const barthelName = (toolBy.barthel && toolBy.barthel.name_zh) || "Barthel";
if (!sample) {
  check("family Morse page skipped because no sample person", false);
} else {
await login(page, "family1");
await go(page, "#/home/" + sample.person_id + "/health");
const familyHealth = await text(page);
check("family full page can open 方示范 health", familyHealth.indexOf("健康记录") >= 0 || familyHealth.indexOf("Morse") >= 0, familyHealth.slice(0, 240));
const familyShape = await page.evaluate(async (id) => {
  await loadLicenceMaps();
  const holo = await rpc("yz_health_hologram", { person: id }) || {};
  const hits = [];
  (holo.systems || []).forEach((s) => {
    (s.items || []).forEach((it) => {
      if ((it.name || "").indexOf("Morse") >= 0) hits.push(s.system);
    });
  });
  return hits;
}, sample.person_id);
for (const system of familyShape) {
  await go(page, "#/home/" + sample.person_id + "/health/sys/" + encodeURIComponent(system));
  const rel = await text(page);
  check("family health view hides Morse score and shows the risk level", rel.replace(/1945/g, "").indexOf("45") < 0 && rel.indexOf("原始分需授权") >= 0 && rel.indexOf("需授权，授权前不显示结果") < 0 && (rel.indexOf("仅记录") >= 0 || rel.indexOf("中风险") >= 0 || rel.indexOf("暂无等级") >= 0), rel.slice(0, 400));
}
const sharedHtml = await page.evaluate(async (names) => {
  S._lockedIndex = null;
  return await relativeHtml({
    mode: "shared",
    display_name: "示例亲属",
    relation_label: "家人",
    assessments: [
      { tool: names.morse, level: "中风险（示例）", score: 45 },
      { tool: names.barthel, level: "基本自理（示例）", score: 90 }
    ]
  });
}, { morse: morseName, barthel: barthelName });
check("shared assessment renderer shows Morse level, hides Morse score, and keeps Barthel", sharedHtml.indexOf(morseName) >= 0 && sharedHtml.indexOf("原始分需授权") >= 0 && sharedHtml.indexOf("中风险") >= 0 && sharedHtml.indexOf("需授权，授权前不显示结果") < 0 && sharedHtml.indexOf(">45<") < 0 && sharedHtml.indexOf("· 45") < 0 && sharedHtml.indexOf(barthelName) >= 0 && sharedHtml.indexOf("90") >= 0, sharedHtml.slice(0, 500));
console.log("NOTE  live family circle is full or contact only. The shared-assessment renderer was checked with a fictional view, and the real family health page was checked above.");
await page.screenshot({ path: path.join(shots, "y1-family-morse-hidden.png") });
}

await browser.close();
server.close();
if (fails.length) {
  console.log("\n" + fails.length + " failed");
  fails.forEach((f) => console.log(" - " + f));
  process.exit(1);
}
console.log("\nAll Y1 B12/B13 checks passed");
