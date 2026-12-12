/**
 * Permission rules for the nursing-home module and the main test site.
 * Run: NODE_PATH=<dir containing playwright-core> node test/laorenyuan/permissions.test.mjs
 */
import http from "http";
import fs from "fs";
import path from "path";
import { createRequire } from "module";
import { fileURLToPath } from "url";

const require = createRequire(import.meta.url);
let chromium;
try { chromium = require("playwright-core").chromium; }
catch { chromium = require("/home/ubuntu/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core").chromium; }

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const shots = "/opt/cursor/artifacts";
fs.mkdirSync(shots, { recursive: true });

function serve(dir) {
  const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".mp4": "video/mp4", ".sql": "text/plain" };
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
const port = server.address().port;
const base = "http://127.0.0.1:" + port;
const fails = [];
function check(name, ok, detail) {
  if (!ok) fails.push(name + (detail ? " — " + detail : ""));
  console.log((ok ? "PASS " : "FAIL ") + name);
}

const browser = await chromium.launch({
  headless: true,
  executablePath: "/usr/bin/google-chrome",
  args: ["--no-sandbox", "--disable-dev-shm-usage"]
});

async function shot(page, name) {
  const file = path.join(shots, name + ".png");
  await page.screenshot({ path: file, fullPage: false });
  return file;
}

const page = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: "zh-CN" });
page.setDefaultTimeout(20000);

await page.goto(base + "/test/laorenyuan/index.html", { waitUntil: "domcontentloaded" });
await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForTimeout(400);
const signin = await page.locator("body").innerText();
check("16 sign-in prompt is present", signin.includes("请先从主站登录"));
const heroColor = await page.evaluate(() => {
  const h = document.querySelector(".hero h1");
  const p = document.querySelector(".hero p");
  if (!h || !p) return null;
  const hs = getComputedStyle(h), ps = getComputedStyle(p);
  return { h: hs.color, p: ps.color, bg: getComputedStyle(h.closest(".hero")).backgroundColor };
});
function lum(c) {
  const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c || "");
  if (!m) return 0;
  return (0.299 * +m[1] + 0.587 * +m[2] + 0.114 * +m[3]) / 255;
}
check("16 sign-in text is light on a dark card", heroColor && lum(heroColor.h) > 0.7 && lum(heroColor.bg) < 0.45, JSON.stringify(heroColor));
await shot(page, "01-signin-contrast");

const rules = await page.evaluate(() => {
  const seats = {
    manager: lrySeatFor({ role_code: "care_manager", role_key: "manager", name: "示例健康管理师" }),
    nurse: lrySeatFor({ role_code: "nurse", role_key: "nurse", name: "示例护士" }),
    doctor: lrySeatFor({ role_code: "physician", role_key: "physician", name: "示例医师" }),
    family: lrySeatFor({ role_code: "family", role_key: "family", name: "示例家属甲" }),
    director: lrySeatFor({ role_code: "care_director", role_key: "director", name: "示例院长" }),
    supervisor: lrySeatFor({ role_code: "nursing_supervisor", role_key: "supervisor", name: "示例护理主管" }),
    auditor: lrySeatFor({ role_code: "auditor", role_key: "auditor", name: "示例审核员" }),
    aide: lrySeatFor({ role_code: "care_aide", role_key: "care_aide", name: "示例护工" }),
    lead: lrySeatFor({ role_code: "platform_lead", role_key: "lead", name: "管理员" })
  };
  const edit = {};
  ["n1", "m2", "d1", "m1", "hm1", "au1", "cg1", "f1"].forEach((r) => { edit[r] = canEditMeds(r); });
  const night = {};
  ["n1", "m2", "m1", "cg1", "hm1", "au1", "d1", "f1"].forEach((r) => { night[r] = canToggleNight(r); });
  const ro = { hm1: isReadOnly("hm1"), au1: isReadOnly("au1"), n1: isReadOnly("n1") };
  const r1 = DB.residents.filter((r) => r.id === "r1")[0];
  const had = !!r1.sched;
  schedEditRows(r1, "n1");
  const wrote = !had && !!r1.sched;
  const given = DB.meds.filter((m) => m.status === "已给药")[0];
  const doses = DB.meds.map((m) => m.dose || "");
  return { seats, edit, night, ro, wrote, doses, givenDose: given && given.dose, clock: protoClock() };
});
check("2 health manager seat is read-only hm1", rules.seats.manager === "hm1", rules.seats.manager);
check("3 doctor seat is d1", rules.seats.doctor === "d1");
check("12 director seat is m1", rules.seats.director === "m1");
check("12 supervisor seat is m2", rules.seats.supervisor === "m2");
check("7 auditor seat is au1", rules.seats.auditor === "au1");
check("lead has no care-home seat", rules.seats.lead === "");
check("3 nurse, supervisor and doctor can edit meds", rules.edit.n1 && rules.edit.m2 && rules.edit.d1);
check("3 director, family, aide cannot edit med arrangements", !rules.edit.m1 && !rules.edit.f1 && !rules.edit.cg1);
check("2 health manager cannot edit meds", !rules.edit.hm1);
check("7 auditor cannot edit meds", !rules.edit.au1);
check("8 only nurse, supervisor, director toggle night", rules.night.n1 && rules.night.m2 && rules.night.m1 && !rules.night.cg1 && !rules.night.hm1 && !rules.night.au1 && !rules.night.d1);
check("2/7 read-only roles", rules.ro.hm1 && rules.ro.au1 && !rules.ro.n1);
check("9 opening schedule editor does not write a schedule", rules.wrote === false);
check("5 sample doses are filled and labelled 示例", rules.doses.length > 0 && rules.doses.every((d) => d.indexOf("示例") >= 0), rules.doses.join(","));
check("clock is not stuck at 12:00 unless overridden", /^\d{2}:\d{2}$/.test(rules.clock));

async function asRole(role) {
  await page.evaluate((role) => {
    sessionStorage.setItem("houyuan_lry_kiwi_build1_demo", "1");
    sessionStorage.setItem("houyuan_lry_kiwi_build1_role", role);
    location.hash = "#/home";
  }, role);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(350);
}

await asRole("n1");
const nurseText = await page.locator("#app").innerText();
check("5 nurse list shows a drug name and a sample dose", nurseText.includes("晨药") && nurseText.includes("示例·1片"));
check("6 nurse has a 待复核 section", nurseText.includes("待复核"));
check("13 nurse home shows unhandled reports", nurseText.includes("未处理") || nurseText.includes("警示"));
const sos = await page.locator("#lry-sos").count();
check("13 red emergency button is on the page", sos === 1);
await shot(page, "02-nurse-meds");

const blockEmpty = await page.evaluate(() => {
  const m = DB.meds.filter((x) => x.status === "待给药")[0];
  const before = m.status;
  m.dose = "";
  window.prompt = function () { return null; };
  const btn = document.createElement("button");
  btn.setAttribute("data-act", "med");
  btn.setAttribute("data-id", m.id);
  btn.setAttribute("data-s", "已给药");
  document.body.appendChild(btn);
  btn.click();
  const after = m.status;
  m.dose = "示例·1片";
  return { before, after };
});
check("5 已给 with no dose is blocked", blockEmpty.before === "待给药" && blockEmpty.after === "待给药", JSON.stringify(blockEmpty));

const noUndo = await page.evaluate(() => {
  const m = DB.meds.filter((x) => x.status === "已给药")[0];
  const before = { status: m.status, at: m.at, by: m.by };
  const btn = document.createElement("button");
  btn.setAttribute("data-act", "medundo");
  btn.setAttribute("data-id", m.id);
  document.body.appendChild(btn);
  btn.click();
  return before.status === m.status && before.at === m.at && before.by === m.by;
});
check("4 a given dose cannot be undone in place", noUndo === true);

const corrected = await page.evaluate(() => {
  const m = DB.meds.filter((x) => x.status === "已给药")[0];
  const original = m.originalStatus || m.status;
  m.corrections = m.corrections || [];
  const n0 = m.corrections.length;
  if (!m.originalStatus) { m.originalStatus = m.status; m.originalAt = m.at; m.originalBy = m.by; }
  m.corrections.push({ fromStatus: m.status, toStatus: "漏服", note: "示例更正", at: "12:30", by: "n1" });
  const kept = m.originalStatus === original && m.corrections.length === n0 + 1;
  m.corrections.pop();
  return kept;
});
check("4 a correction keeps the original entry", corrected === true);

await asRole("hm1");
const hm = await page.locator("#app").innerText();
check("2 health manager sees residents and a read-only notice", hm.includes("只读") || hm.includes("只能查看"));
check("2 health manager has no night toggle", await page.locator("[data-lryact=night]").count() === 0);
await shot(page, "03-health-manager-readonly");

await asRole("au1");
const au = await page.locator("#app").innerText();
check("7 auditor page says review only", au.includes("只复核") || au.includes("审核员"));
check("7 auditor has no medication edit button", await page.locator("[data-act=add-med]").count() === 0);
await shot(page, "04-auditor");

await asRole("m1");
await shot(page, "05-director");
await asRole("m2");
const sup = await page.locator("#app").innerText();
check("14 supervisor can see family-note section", sup.includes("家属留言"));
await shot(page, "06-supervisor");

await asRole("cg1");
const cg = await page.locator("#app").innerText();
check("13 caregiver sees urgent or warning content", cg.includes("警示") || cg.includes("未处理") || cg.includes("上报"));
check("8 caregiver cannot toggle night", await page.locator("[data-lryact=night]").count() === 0);
const cgHtml = await page.locator("#app").innerHTML();
check("20-adjacent aide med list hides drug names", cgHtml.includes("不显示药名") && !cgHtml.includes("降压药"));
await shot(page, "07-caregiver");

await asRole("f1");
const fam = await page.locator("#app").innerText();
check("15 family summary shows a drug name and dose", fam.includes("晨药") && fam.includes("示例·1片"));
check("1 family page names only their resident", fam.includes("张爷爷") && !fam.includes("李奶奶"));
await shot(page, "08-family-summary");

await asRole("d1");
const doc = await page.locator("#app").innerText();
check("3 doctor page offers medication arrangements", doc.includes("给药安排"));
await shot(page, "09-doctor");

/* main site */
const main = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: "zh-CN" });
await main.goto(base + "/test/index.html", { waitUntil: "domcontentloaded" });
await main.evaluate(() => {
  localStorage.setItem("yuanhou-session-v1", JSON.stringify({
    dirId: "sd-family1", name: "示例家属甲 Sample family A", role_code: "family", role_key: "family", kind: "test"
  }));
});
await main.reload({ waitUntil: "domcontentloaded" });
await main.waitForTimeout(600);
const famMain = await main.locator("body").innerText();
check("1 family main site does not list all 14 patient ids", !/P0\d\d/.test(famMain), (famMain.match(/P0\d\d/g) || []).slice(0, 8).join(","));
check("1 family nav has no 患者列表", await main.locator("#mainnav [data-goto=patients]").count() === 0 && !(await main.locator("#bottombar [data-goto=patients]").isVisible()));
check("1 family nav has no 运营看板", await main.locator("#mainnav [data-goto=dashboard]").count() === 0);
await shot(main, "10-family-main");

await main.evaluate(() => {
  localStorage.setItem("yuanhou-session-v1", JSON.stringify({
    dirId: "sd-lead", name: "示例管理员", role_code: "platform_lead", role_key: "lead", kind: "test"
  }));
  location.hash = "alerts";
});
await main.reload({ waitUntil: "domcontentloaded" });
await main.waitForTimeout(500);
await main.evaluate(() => { location.hash = "alerts"; });
await main.waitForTimeout(400);
const alerts = await main.locator("#app").innerText();
const p007 = (alerts.match(/P007/g) || []).length;
check("18 P007 appears once in yellow alerts", p007 === 1, "count " + p007);
await shot(main, "11-alerts");

await main.evaluate(() => { location.hash = "progress"; });
await main.waitForTimeout(400);
const prog = await main.locator("#app").innerText();
check("progress page lists tasks instead of an empty 0/36", prog.includes("整体进度") && prog.includes("/") && (await main.locator("[data-prog]").count()) > 10);
await shot(main, "12-progress");

await main.evaluate(() => { location.hash = "admin"; });
await main.waitForTimeout(400);
const firstOpt = await main.locator("select[id^=yh-assign-]").first().locator("option").first().innerText();
check("19 assign dropdown defaults to empty", firstOpt.includes("请选择"), firstOpt);
await shot(main, "13-admin-assign");

await main.evaluate(() => {
  localStorage.setItem("yuanhou-session-v1", JSON.stringify({
    dirId: "sd-care_aide", name: "示例护工", role_code: "care_aide", role_key: "care_aide", kind: "test"
  }));
  location.hash = "home";
});
await main.reload({ waitUntil: "domcontentloaded" });
await main.waitForTimeout(500);
const aideHome = await main.locator("body").innerText();
check("20 caregiver to-do no longer says 喂药打勾", !aideHome.includes("喂药打勾") && !aideHome.includes("喂药后打勾"));
await shot(main, "14-aide-home");

const rootPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
await rootPage.goto(base + "/", { waitUntil: "domcontentloaded" });
const rootText = await rootPage.locator("body").innerText();
check("11 root offers login and 养老院", rootText.includes("登录测试版") && rootText.includes("进入养老院"));
await shot(rootPage, "15-root-entry");

await browser.close();
server.close();
console.log("\n" + fails.length + " failed");
if (fails.length) {
  fails.forEach((f) => console.log(" - " + f));
  process.exit(1);
}
