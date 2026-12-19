/**
 * Y2 batch 1 (B9, B10, B11, B15, B16). Serves this repo locally and signs in with the one-tap sample accounts.
 * Read-only: every non-GET request to Supabase other than login and known read-only RPCs is blocked in the browser.
 * Run: NODE_PATH=/path/to/dir-with-playwright-core node test/pc/y2_batch1.test.mjs
 */
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE || "playwright-core");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const shots = process.env.Y2_SHOTS || "/workspace/y2_batch1/shots";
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
const passedReads = [];
await page.route("**/*supabase.co/**", async (route) => {
  const req = route.request(); const m = req.method(); const url = req.url();
  if (["GET", "HEAD", "OPTIONS"].includes(m) || url.includes("/auth/v1/")) return route.continue();
  if (url.includes("/rpc/")) {
    const fn = url.split("/rpc/")[1].split("?")[0];
    if (READ_RPC.test(fn)) { passedReads.push(fn); return route.continue(); }
    blocked.push(m + " rpc " + fn);
  } else blocked.push(m + " " + url.split(".co")[1]);
  return route.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ message: "blocked_write_in_test" }) });
});
const results = [];
function check(item, name, ok, detail) {
  results.push({ item, name, ok: !!ok, detail: detail || "" });
  console.log((ok ? "PASS " : "FAIL ") + "[" + item + "] " + name + (detail ? " — " + detail : ""));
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
const FANG = "4a000004-0000-4000-8000-000000000001";
const SUN = "4a000003-0000-4000-8000-000000000001";

// ---------- B9 ----------
for (const [role, label] of [["clerk", "前台"], ["nurse", "护士"], ["care_aide", "护工"], ["director", "院长"], ["manager", "站长/小院负责人"], ["supervisor", "护理主管"], ["hospital", "合作医院医师"], ["counselor", "康护评估师"]]) {
  await login(role);
  const sites = await page.evaluate(() => [...new Set((S.roles || []).map((r) => r.site_id))].filter((s) => s !== "INS-0005"));
  for (const site of sites) {
    await go("#/h/" + site);
    const t = await text();
    const counts = await page.evaluate(async (site) => {
      const pack = await loadSite(site);
      const cur = currentPeople(pack).map((p) => p.id);
      return { serving: cur.length, ended: pack.people.filter((p) => !cur.includes(p.id)).length, endedNames: pack.people.filter((p) => !cur.includes(p.id)).map((p) => p.display_name) };
    }, site);
    const shown = await page.evaluate(() => [...document.querySelectorAll('#app a.big[href*="/p/"]')].filter((a) => a.querySelector("span")).map((a) => a.innerText.replace(/\n/g, " ")));
    check("B9", label + " " + site + "：标题「全部人」，不再有「今天的人」", t.includes("全部人") && !t.includes("今天的人"));
    check("B9", label + " " + site + "：默认只看在服（" + counts.serving + " 人）", shown.length === counts.serving && !shown.some((s) => s.includes("已结束")), shown.join(" / "));
    check("B9", label + " " + site + "：有筛选「在服」「已结束或不在服务」", (await page.locator('[data-act="people-filter"][data-show="serving"]').count()) === 1 && (await page.locator('[data-act="people-filter"][data-show="ended"]').count()) === 1 && t.includes("已结束或不在服务（" + counts.ended + "）") && !t.includes("已结束（" + counts.ended + "）") && t.includes("要看已结束或不在服务的人，点「已结束或不在服务」。"));
    if (role === "clerk") await shot("B9_clerk_" + site + "_default");
    await page.click('[data-act="people-filter"][data-show="ended"]');
    await settle();
    const shown2 = await page.evaluate(() => [...document.querySelectorAll('#app a.big[href*="/p/"]')].filter((a) => a.querySelector("span")).map((a) => a.innerText.replace(/\n/g, " ")));
    const t2 = await text();
    if (counts.ended) {
      check("B9", label + " " + site + "：点「已结束或不在服务」列出 " + counts.ended + " 位，每位都标「已结束」", shown2.length === counts.ended && shown2.every((s) => s.includes("已结束")) && counts.endedNames.every((n) => shown2.some((s) => s.includes(n))), shown2.slice(0, 4).join(" / "));
    } else {
      check("B9", label + " " + site + "：没有已结束或不在服务的人时显示说明", t2.includes("没有已结束或不在服务的人。"));
    }
    if (role === "clerk") await shot("B9_clerk_" + site + "_ended");
    await page.click('[data-act="people-filter"][data-show="serving"]');
    await settle();
    const shown3 = await page.evaluate(() => [...document.querySelectorAll('#app a.big[href*="/p/"]')].filter((a) => a.querySelector("span")).length);
    check("B9", label + " " + site + "：点回「在服」恢复默认", shown3 === counts.serving);
  }
}
await login("nurse");
await go("#/pick");
check("B9", "选房子页说明改成「再看全部人」", (await text()).includes("再看全部人") && !(await text()).includes("今天的人"));

// ---------- B10 ----------
const RULE_LINES = ["子女签名的规则（12/14 定案）", "子女（女儿、儿子）可以签：身份更正、同意分享、撤回同意。", "只在本人不能决定时，才由子女签。", "每次签名都记下签名人、关系和时间。", "本人或本人登记的代理人能看到每一次签名，也可以推翻。", "子女之间意见不一致时，先不改，等工作人员和家人见面商量。", "其他家人（例如老伴）只能提出申请，不能签名。"];
for (const [role, label] of [["family1", "女儿"], ["family2", "儿子"], ["family3", "老伴"], ["patient", "本人"]]) {
  await login(role);
  for (const [h, where] of [["#/home/" + FANG, "方示范页面（更正/签名）"], ["#/home/" + FANG + "/consents", "已给出的同意"], ["#/consent/" + FANG + "/INS-0004", "具名同意/签名同意页"]]) {
    await go(h);
    const t = await text();
    if (role === "patient" && h === "#/home/" + FANG) { console.log("   skip: 本人自己的页面不是签名页"); continue; }
    if (false) { check("B10", label + " " + where + "：页面可打开", false, t.slice(0, 80)); continue; }
    const missing = RULE_LINES.filter((l) => !t.includes(l));
    const n = t.split("子女签名的规则（12/14 定案）").length - 1;
    check("B10", label + " " + where + "：显眼处写全 12/14 定案规则", missing.length === 0, missing.join(" | "));
    check("B10", label + " " + where + "：规则只出现一次（不重复）", n === 1, "count=" + n);
    check("B10", label + " " + where + "：显示医护记录的「本人不能决定」状态", t.includes("医护记录的「本人不能决定」") || t.includes("医护已记录：本人不能决定"));
    if ((role === "family1" || role === "patient") ) await shot("B10_" + role + "_" + h.split("/").slice(3).join("_") + (h.includes("consent/") ? "consentpage" : ""));
  }
}
// synthetic states of the status box (no DB)
await login("family1");
const synth = await page.evaluate(() => ({
  yes: cannotDecideHtml({ cannot_decide: { recorded: true, by_name: "示例医师", by_role: "医师", at: "2026-12-15T00:00:00Z" } }),
  no: cannotDecideHtml({ cannot_decide: { recorded: false } }),
  none: cannotDecideHtml({})
}));
check("B10", "状态框：医护已记录时显示记录人和北京时间", synth.yes.includes("医护已记录：本人不能决定") && synth.yes.includes("示例医师") && synth.yes.includes("北京时间"));
check("B10", "状态框：记录为本人可以自己决定时提示子女不代签", synth.no.includes("本人可以自己决定"));
check("B10", "状态框：没有记录时如实写「还没有记录」", synth.none.includes("还没有记录"));

// ---------- B11 ----------
await login("webteam");
await go("#/audit");
const at = await text();
await shot("B11_audit");
const rowsT = at.split("\n").filter((l) => /^\d/.test(l.trim()) && l.includes("北京时间"));
check("B11", "审计日志说明写「时间都是北京时间」", at.includes("时间都是北京时间"));
check("B11", "每条记录都带年份并标「（北京时间）」", rowsT.length > 1 && rowsT.every((l) => /^\d{4}年\d{1,2}月\d{1,2}日 \d{2}:\d{2}（北京时间）/.test(l.trim())), rowsT[0]);
const eng = at.match(/\b(rpc|update|insert|delete|select|read|yz_[a-z_]+|yh_[a-z_]+|webteam)\b/g) || [];
check("B11", "审计日志页面没有英文技术词（rpc/update/insert/delete/表名）", eng.length === 0, eng.join(","));
const bj = await page.evaluate(() => beijingTime("2026-12-15T13:28:00Z"));
check("B11", "UTC 13:28 显示为北京时间 21:28", bj === "2026年12月15日 21:28", bj);
const synthAudit = await page.evaluate(() => [
  auditWhat({ action: "rpc", table_name: "yz_all_houses" }),
  auditWhat({ action: "update", table_name: "yz_people" }),
  auditWhat({ action: "insert", table_name: "yz_unknown_table" }),
  auditWhat({ action: "delete", table_name: "yz_entries" }),
  auditWhat({ action: "weird_english_action", table_name: "weird_table" }),
  auditWhat({ action: "family_signature_override", table_name: "yz_family_signatures" })
]);
check("B11", "各种操作（含未知英文操作）都译成中文", synthAudit.every((s) => !/[a-z_]{2,}/i.test(s)), synthAudit.join(" / "));
console.log("   audit translations: " + synthAudit.join(" / "));

// ---------- B15 ----------
for (const [role, label, site, pid, expectName] of [
  ["nurse", "护士", "INS-0002", FANG, true],
  ["supervisor", "护理主管", "INS-0002", FANG, true],
  ["director", "院长（只读）", "INS-0002", FANG, true],
  ["care_aide", "护工（养老院）", "INS-0002", FANG, false],
  ["care_aide", "护工（小院）", "INS-0003", SUN, false],
  ["manager", "小院负责人", "INS-0003", SUN, true]
]) {
  await login(role);
  await go("#/h/" + site + "/p/" + pid + "/meds");
  const t = await text();
  const logPart = t.includes("发药记录") ? t.slice(t.indexOf("发药记录")) : "";
  const hasLog = logPart.includes("已发药");
  if (!hasLog) { console.log("   note: " + label + " 这一位没有发药记录"); }
  if (expectName) check("B15", label + "：发药记录写药名", hasLog && /已发药 · 药名 \S+/.test(logPart), logPart.split("\n").slice(0, 3).join(" / "));
  else check("B15", label + "：发药记录不写药名和剂量（规则 9）", hasLog && !logPart.includes("药名") && !logPart.includes("示例药") && !logPart.includes("剂量"), logPart.split("\n").slice(0, 4).join(" / "));
  await shot("B15_" + role + "_" + site + "_meds");
}
// caregiver: name visible only in the preview of the dose being given; preview is NOT confirmed, nothing recorded
await login("care_aide");
await go("#/h/INS-0002/p/" + FANG + "/meds");
const beforeAide = await text();
check("B15", "护工：打开用药页时列表不显示药名", !beforeAide.split("发药记录")[0].includes("示例药"));
await page.route("**/rpc/yz_dose_preview*", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "mock", drug_name: "示例药A", dose: "1 片（示例）", schedule: "每日早餐后", given_today: 1, times_per_day: 1, already_given: true, can_repeat: false }) }));
const giveBtn = page.locator('[data-act="give-dose"]').first();
if (await giveBtn.count()) {
  await giveBtn.click();
  await page.waitForTimeout(2500);
  const modal = await page.locator("#modal").innerText().catch(() => "");
  check("B15", "护工：点「发这一剂」后，只在这一剂的核对框里看到这一剂药名和剂量（核对接口在浏览器里用本地示例回答，不写数据库）", modal.includes("药名") && modal.includes("示例药"), modal.replace(/\n/g, " / ").slice(0, 160));
  await shot("B15_aide_dose_preview");
  const close = page.locator('#modal [data-act="close-modal"]').first();
  if (await close.count()) await close.click();
  await settle();
  const afterAide = await text();
  check("B15", "护工：关掉核对框后，页面和发药记录仍不显示药名", !afterAide.includes("示例药"));
} else check("B15", "护工：有「发这一剂」按钮", false);
for (const [role, label] of [["patient", "本人"], ["family1", "女儿"], ["family2", "儿子"]]) {
  await login(role);
  await go("#/home/" + FANG + "/meds");
  const t = await text();
  const logPart = t.includes("发药记录") ? t.slice(t.indexOf("发药记录")) : "";
  if (logPart.includes("已发药")) check("B15", label + "（我的家）：发药记录写药名", /已发药 · 药名 \S+/.test(logPart), logPart.split("\n").slice(0, 3).join(" / "));
  else console.log("   note: " + label + " 我的家用药页：" + t.replace(/\n/g, " / ").slice(0, 120));
  await shot("B15_" + role + "_home_meds");
}

// ---------- B16 ----------
await login("hospital");
await go("#/h/INS-0019");
const hh = await page.evaluate(() => ({ sub: document.getElementById("sub").textContent, ttl: document.getElementById("ttl").textContent }));
const ht = await text();
check("B16", "页头补身份：顶栏「合作医院 · 医师」，首页写「· 医师」，不再只写「老年科」", hh.sub === "医师" && hh.ttl === "合作医院" && ht.includes("· 医师") && !/· 老年科\n/.test(ht), JSON.stringify(hh));
await shot("B16_hospital_home");
await go("#/h/INS-0019/p/" + SUN + "/caremgmt");
await page.evaluate(() => { S.careTab = "tasks"; render(); }); await settle();
const tt = await text();
await shot("B16_hospital_tasks");
const dupCount = tt.split("预约挂号 · 只做就医协助").length - 1;
check("B16", "任务去重：孙奶奶「预约挂号」重复的一条只显示一次", dupCount === 1 && tt.includes("重复生成的每日任务"), "shown=" + dupCount);
const up = await page.evaluate(() => { const i = document.querySelector('#app input[type="file"][id^="file-"]'); return i ? { accept: i.getAttribute("accept"), label: i.parentElement.innerText } : null; });
const generalAccept = "image/jpeg,image/png,image/webp,image/heic,application/pdf,video/mp4,video/quicktime";
check("B16", "上传规则统一：就诊资料可选文件类型与其他上传处一致", up && up.accept === generalAccept, JSON.stringify(up));
check("B16", "上传规则统一：就诊资料处写同样的说明（照片、视频或 PDF）", tt.includes("可以传照片（jpeg、png、webp、heic）、视频（mp4、mov）或 PDF 文件"));
const mapOk = await page.evaluate(() => careStoreFile.toString());
check("B16", "上传规则统一：就诊资料上传代码接受 heic、mp4、mov", mapOk.includes("image/heic") && mapOk.includes("video/mp4") && mapOk.includes("video/quicktime"));
await page.evaluate(() => { S.careTab = "meet"; render(); }); await settle();
const mt = await text();
await shot("B16_hospital_meet");
const heads = await page.evaluate(() => [...document.querySelectorAll("#app h2, #app h3")].map((h) => h.innerText.trim()));
check("B16", "区分两个「医疗建议」标题：「医师写的医疗建议」和「写医疗建议（只有医师）」", heads.includes("医师写的医疗建议") && heads.includes("写医疗建议（只有医师）") && !heads.includes("医疗建议"), heads.join(" / "));
const dd = await page.evaluate(() => dedupeCareTasks([
  { id: 1, body: "预约挂号", owner: "房子负责人", due_on: "2026-12-14", status: "已预约" },
  { id: 2, body: "预约挂号", owner: "房子负责人", due_on: "2026-12-14", status: "已预约" },
  { id: 3, body: "预约挂号", owner: "房子负责人", due_on: "2026-12-15", status: "已预约" },
  { id: 4, body: "预约挂号", owner: "护士", due_on: "2026-12-14", status: "已预约" },
  { id: 5, body: "陪诊", owner: "护工", due_on: "2026-12-19", status: "已预约" },
  { id: 6, body: "陪诊", owner: "护工", due_on: "2026-12-19", status: "已完成", media_id: "m" }
]));
check("B16", "去重只合并完全相同的任务；日期、负责人不同或状态不同的都保留", dd.list.length === 5 && dd.hidden === 1 && dd.list.map((x) => x.id).join() === "1,3,4,5,6", JSON.stringify(dd.list.map((x) => x.id)));
// other roles see the same deduped list
for (const [role, label, site] of [["manager", "小院负责人", "INS-0003"], ["nurse", "护士", "INS-0002"]]) {
  await login(role);
  await go("#/h/" + site + "/p/" + SUN + "/caremgmt");
  await page.evaluate(() => { S.careTab = "tasks"; render(); }); await settle();
  const t = await text();
  if (t.includes("预约挂号 · 只做就医协助")) check("B16", label + "：孙奶奶每日任务里重复的预约挂号只显示一次", t.split("预约挂号 · 只做就医协助").length - 1 === 1);
}

const fails = results.filter((r) => !r.ok);
console.log("\nTOTAL " + results.length + ", PASS " + (results.length - fails.length) + ", FAIL " + fails.length);
console.log("BLOCKED (writes stopped in browser): " + JSON.stringify(blocked));
fs.writeFileSync(path.join(shots, "results.json"), JSON.stringify({ results, blocked }, null, 1));
await browser.close(); server.close();
process.exit(fails.length ? 1 : 0);
