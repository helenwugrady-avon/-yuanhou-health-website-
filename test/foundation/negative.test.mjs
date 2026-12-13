// 第1步 底座 · 后台反向测试 Step 1 backend negative tests.
// Uses only the PUBLIC anon key and each test account's own session (password Demo1234).
// Run: node test/foundation/negative.test.mjs
const URL_ = "https://irnienajeojeuorimafh.supabase.co", KEY = "sb_publishable_0LNhU4J_kEWdpSyolmxVtQ_rHcRbu3f", PW = "Demo1234";
const results = [];
const ok = (name, cond, info = "") => { results.push({ name, pass: !!cond }); console.log((cond ? "PASS " : "FAIL ") + name + (info ? "  — " + info : "")); };
const TOK = {}, UID = {};
async function login(l) {
  const r = await fetch(URL_ + "/auth/v1/token?grant_type=password", { method: "POST", headers: { apikey: KEY, "content-type": "application/json" }, body: JSON.stringify({ email: l + "@test.yuanhou.local", password: PW }), signal: AbortSignal.timeout(20000) });
  const j = await r.json(); if (!j.access_token) throw new Error("login failed " + l + " " + JSON.stringify(j));
  TOK[l] = j.access_token; UID[l] = j.user.id; return j.access_token;
}
function api(tok) {
  const h = { apikey: KEY, "content-type": "application/json", Prefer: "return=representation" }; if (tok) h.authorization = "Bearer " + tok;
  const go = async (m, p, b) => { const r = await fetch(URL_ + "/rest/v1/" + p, { method: m, headers: h, body: b === undefined ? undefined : JSON.stringify(b), signal: AbortSignal.timeout(20000) }); return { status: r.status, body: await r.json().catch(() => null) }; };
  return { get: p => go("GET", p), post: (p, b) => go("POST", p, b), patch: (p, b) => go("PATCH", p, b), del: p => go("DELETE", p), rpc: (f, b) => go("POST", "rpc/" + f, b || {}) };
}
const arr = x => Array.isArray(x) ? x : [];
const roles = ["director", "supervisor", "auditor", "lead", "manager", "nurse", "physician1", "care_aide", "family1", "family_lry", "patient"];
const S = {}; for (const l of roles) S[l] = api(await login(l));
const anon = api(null);
const stamp = "neg-test " + new Date().toISOString();

ok("匿名看不到人员 anon cannot read persons", arr((await anon.get("yh_persons?select=id")).body).length === 0);
ok("匿名看不到录入 anon cannot read entries", arr((await anon.get("entries?select=id")).body).length === 0);

const me1 = arr((await S.family1.rpc("yh_my_people")).body);
ok("family1 只连 方示范 PER-0001（主站和养老院页同一个人）", me1.length === 1 && me1[0].person_id === "PER-0001" && me1[0].main_site_patient === "patient-zero", me1.map(x => x.display_name).join(","));
const meL = arr((await S.family_lry.rpc("yh_my_people")).body);
ok("family_lry 只连 张爷爷 PER-0002 (r1)", meL.length === 1 && meL[0].lry_resident === "r1");
const pm = arr((await S.patient.rpc("yh_my_account")).body);
ok("patient 账号的人编号 = PER-0001（账号≠人）", pm.length === 1 && pm[0].person_id === "PER-0001");

const f1p = arr((await S.family1.get("yh_persons?select=id")).body).map(x => x.id);
ok("错的家属看不到别人 family1 sees only PER-0001", f1p.length === 1 && f1p[0] === "PER-0001", f1p.join(","));
ok("family_lry 看不到 方示范 的录入", arr((await S.family_lry.get("entries?select=id&patient_id=eq.patient-zero")).body).length === 0);
ok("family1 看不到 P001 档案", arr((await S.family1.get("yh_persons?id=eq.PER-0101")).body).length === 0);
ok("family_lry 打不开 方示范 的房间 (yh_open_room=false)", (await S.family_lry.rpc("yh_open_room", { p_person: "PER-0001", p_room: "summary" })).body === false);

ok("跨机构：养老院护工看不到平台客户 方示范", arr((await S.care_aide.get("yh_persons?id=eq.PER-0001")).body).length === 0);
ok("跨机构：院长看不到小院客户", arr((await S.director.get("yh_persons?id=eq.PER-0301")).body).length === 0);
ok("跨机构：健康管理师看不到养老院老人", arr((await S.manager.get("yh_persons?id=eq.PER-0002")).body).length === 0);
ok("两家机构的护士两边都能看", arr((await S.nurse.get("yh_persons?id=in.(PER-0001,PER-0002)")).body).length === 2);

const fe = await S.family1.post("entries", { patient_id: "patient-zero", kind: "med", entry_date: "2026-12-13", payload: { test: stamp }, entered_by_name: "冒充 医生" });
ok("家属不能加药（后台拒绝）", fe.status >= 400, String(fe.status));
const me = await S.manager.post("entries", { patient_id: "patient-zero", kind: "med", entry_date: "2026-12-13", payload: { test: stamp } });
ok("健康管理师对药单只读（后台拒绝）", me.status >= 400, String(me.status));
const ca = await S.care_aide.post("entries", { patient_id: null, kind: "med", entry_date: "2026-12-13", payload: { test: stamp } });
ok("护工不能加药（后台拒绝）", ca.status >= 400, String(ca.status));
const ne = await S.nurse.post("entries", { patient_id: "patient-zero", kind: "med", entry_date: "2026-12-13", payload: { fields: { drug: "示例药（测试）" }, test: stamp }, entered_by: "00000000-0000-0000-0000-000000000000", entered_by_name: "示例医师（冒充）" });
ok("护士可以加药", ne.status === 201, String(ne.status));
const nrow = arr(ne.body)[0] || {};
ok("录入人自动=登录的人，不能冒充", nrow.entered_by === UID.nurse && /示例护士/.test(nrow.entered_by_name || ""), nrow.entered_by_name);
const pe = await S.physician1.post("entries", { patient_id: "patient-zero", kind: "med", entry_date: "2026-12-13", payload: { test: stamp } });
ok("医生可以改药单", pe.status === 201, String(pe.status));
const fn = await S.family1.post("entries", { patient_id: "patient-zero", kind: "log_day", entry_date: "2026-12-13", payload: { test: stamp }, entered_by_name: "示例护士" });
ok("家属记一天：录入人是家属自己", fn.status === 201 && /示例家属甲/.test((arr(fn.body)[0] || {}).entered_by_name || ""), (arr(fn.body)[0] || {}).entered_by_name);
const fx = await S.family1.post("entries", { patient_id: "P001", kind: "log_day", entry_date: "2026-12-13", payload: { test: stamp } });
ok("家属不能给别人写记录", fx.status >= 400, String(fx.status));
if (nrow.id) { const up = await S.family1.patch("entries?id=eq." + nrow.id, { payload: { hacked: true } }); ok("家属不能改护士的记录", arr(up.body).length === 0, String(up.status)); }

const exp = await S.director.post("yh_consents", { person_id: "PER-0003", grantee_user_id: UID.family_lry, room: "all", purpose: stamp + " 过期测试", granted_by: UID.director, expires_at: "2026-12-01T00:00:00Z" });
ok("院长可以登记授权（已过期的）", exp.status === 201, String(exp.status) + " " + JSON.stringify(exp.body).slice(0, 120));
ok("过期授权立刻无效", arr((await S.family_lry.get("yh_persons?id=eq.PER-0003")).body).length === 0);
const g = await S.director.post("yh_consents", { person_id: "PER-0004", grantee_user_id: UID.family_lry, room: "all", purpose: stamp + " 撤回测试", granted_by: UID.director });
const gid = (arr(g.body)[0] || {}).id;
ok("有效授权 → 能看", arr((await S.family_lry.get("yh_persons?id=eq.PER-0004")).body).length === 1);
const rv = await S.director.patch("yh_consents?id=eq." + gid, { revoked_at: new Date().toISOString() });
ok("撤回授权", rv.status === 200 && (arr(rv.body)[0] || {}).revoked_at, String(rv.status));
ok("撤回后立刻看不到", arr((await S.family_lry.get("yh_persons?id=eq.PER-0004")).body).length === 0);
const rr = await S.director.patch("yh_consents?id=eq." + gid, { revoked_at: null });
ok("撤回后不能恢复或改写", rr.status >= 400, String(rr.status));
const dl = await S.director.del("yh_consents?id=eq." + gid);
ok("授权记录删不掉（历史保留）", arr(dl.body).length === 0, String(dl.status));
ok("撤回的授权还在、可追溯", arr((await S.director.get("yh_consents?id=eq." + gid)).body).length === 1);
const fs = await S.family_lry.post("yh_consents", { person_id: "PER-0005", grantee_user_id: UID.family_lry, room: "all", granted_by: UID.family_lry });
ok("家属不能给自己授权", fs.status >= 400, String(fs.status));

await S.family1.rpc("yh_open_room", { p_person: "PER-0001", p_room: "summary" });
const al = arr((await S.lead.get("yh_audit_log?select=action,table_name,person_id,actor_role,record_id&order=id.desc&limit=300")).body);
ok("审计：查看留痕", al.some(x => x.action === "view" && x.person_id === "PER-0001" && x.actor_role === "family"));
ok("审计：被拒绝的查看也留痕", al.some(x => x.action === "view_refused"));
ok("审计：加药留痕", al.some(x => x.table_name === "entries" && x.action === "insert" && x.actor_role === "nurse"));
const dirAl = arr((await S.director.get("yh_audit_log?select=action,record_id&table_name=eq.yh_consents&order=id.desc&limit=50")).body);
ok("审计：撤回留痕", dirAl.some(x => x.action === "update" && x.record_id === String(gid)));
const ai = await S.auditor.post("yh_audit_log", { action: "fake" });
ok("审计日志不能手写", ai.status >= 400, String(ai.status));
ok("家属看不到别人的审计（自己的操作除外）", arr((await S.family_lry.get("yh_audit_log?person_id=eq.PER-0001&select=actor_user_id")).body).every(x => x.actor_user_id === UID.family_lry));
ok("审核员（养老院）看不到平台客户的审计", arr((await S.auditor.get("yh_audit_log?person_id=eq.PER-0001&actor_user_id=neq." + UID.auditor)).body).length === 0);

const ic = arr((await S.lead.rpc("yh_find_identity_conflicts")).body);
ok("身份冲突能发现（同一示例电话挂两个人档案）", ic.some(x => x.person_ids.includes("PER-0301") && x.person_ids.includes("PER-0999")), JSON.stringify(ic));
ok("家属查不到身份冲突列表", arr((await S.family1.rpc("yh_find_identity_conflicts")).body).length === 0);

const es = await S.family1.patch("yh_accounts?login=eq.family1", { role: "director" });
ok("不能自己改岗位", es.status >= 400 || arr(es.body).length === 0, String(es.status));

// PR #11 复审：健康管理师只看不改。被拒绝的写入不会留下记录；若意外成功（修正未生效），也不删除，只记为失败。
const mgrRead = arr((await S.manager.get("yh_consents?select=id,person_id&person_id=eq.PER-0001")).body);
ok("健康管理师仍能查看 方示范 的授权（只看）", mgrRead.length >= 1, String(mgrRead.length));
const mc = await S.manager.post("yh_consents", { person_id: "PER-0001", grantee_user_id: UID.family2, room: "summary", purpose: stamp + " manager 反向测试", granted_by: UID.manager });
ok("健康管理师不能给授权（后台拒绝）", mc.status >= 400, String(mc.status));
const fam1c = arr((await S.director.get("yh_consents?select=id,revoked_at&person_id=eq.PER-0001&revoked_at=is.null&limit=1")).body)[0];
if (fam1c) { const mr = await S.manager.patch("yh_consents?id=eq." + fam1c.id, { revoked_at: new Date().toISOString() });
  ok("健康管理师不能撤回授权（后台拒绝）", mr.status >= 400 || arr(mr.body).length === 0, String(mr.status));
  ok("该授权仍然有效", arr((await S.director.get("yh_consents?select=revoked_at&id=eq." + fam1c.id)).body).every(x => !x.revoked_at)); }
const ms = await S.manager.post("yh_service_relationships", { person_id: "PER-0001", institution_id: "INS-0003", relation: "client", created_by: UID.manager });
ok("健康管理师不能新增服务关系（后台拒绝）", ms.status >= 400, String(ms.status));
const sr1 = arr((await S.manager.get("yh_service_relationships?select=id,institution_id&person_id=eq.PER-0001&limit=1")).body)[0];
ok("健康管理师仍能查看服务关系（只看）", !!sr1);
if (sr1) { const mu = await S.manager.patch("yh_service_relationships?id=eq." + sr1.id, { institution_id: sr1.institution_id === "INS-0003" ? "INS-0001" : "INS-0003" });
  ok("健康管理师不能改服务关系、不能把人改到别的机构（后台拒绝）", mu.status >= 400 || arr(mu.body).length === 0, String(mu.status));
  ok("服务关系没有被改动", (arr((await S.manager.get("yh_service_relationships?select=institution_id&id=eq." + sr1.id)).body)[0] || {}).institution_id === sr1.institution_id); }

const fails = results.filter(r => !r.pass).length;
console.log("\n" + (results.length - fails) + "/" + results.length + " passed");
process.exit(fails ? 1 : 0);
