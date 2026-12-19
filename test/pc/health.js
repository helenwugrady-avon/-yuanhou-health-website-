"use strict";
/* 家脉 v3.14.10 的身体图。分级由数据库按 autoTier / tierOf / sysLevel 算好，这里只画。 */
var HOLO_POS = { "神经与认知": [53, 8], "眼与耳鼻喉": [62, 14.5], "口腔": [55.5, 20], "呼吸系统": [62, 26], "心血管系统": [52, 29.5], "消化系统": [54, 38], "肾脏与泌尿系统": [47, 46], "骨骼肌肉系统": [56, 65], "皮肤": [32.5, 44] };
var BODY_SYS = ["神经与认知", "眼与耳鼻喉", "口腔", "呼吸系统", "心血管系统", "消化系统", "肾脏与泌尿系统", "骨骼肌肉系统", "皮肤"];
var HC = { high: "#ff6b5e", mid: "#ffa94d", low: "#ffd43b", ok: "#3be38a" };
var TIER_SYM = { high: "▲", mid: "◆", low: "●", ok: "✓", info: "·", none: "–" };
var TIER_ORDER = { none: -1, info: 0, ok: 1, low: 2, mid: 3, high: 4 };
var HEALTH_ITEMS = [
  ["sbp", "收缩压", "mmHg"],
  ["dbp", "舒张压", "mmHg"],
  ["fbg", "空腹血糖", "mmol/L"],
  ["weight", "体重", "kg"],
  ["hr", "心率", "次/分"]
];
var HOLO_CAP = "示意图，不是照片";

function tierOf(r) { return (r && (r.tierSet || r.tier)) || "info"; }
function autoTier(r) { return [tierOf(r), (r && r.why) || ""]; }
function sysLevel(rs) {
  if (!rs || !rs.length) return "none";
  var lvl = "info";
  rs.forEach(function (r) { var tr = tierOf(r); if ((TIER_ORDER[tr] || 0) > (TIER_ORDER[lvl] || 0)) lvl = tr; });
  return lvl === "info" ? "ok" : lvl;
}
function isAideViewer() {
  if (S.aide) return true;
  if (S.current && (S.current.login === "care_aide" || S.current.login === "orgaide")) return true;
  return (S.roles || []).some(function (r) { return r.house_role === "care_aide"; });
}
function healthHideMed(rec) {
  if (!isAideViewer()) return false;
  var t = (rec && (rec.type || rec.record_type)) || "";
  return t === "med_link" || t === "prescription" || t === "med";
}
/* 需授权量表在授权前不显示原始分数。风险等级（label / level / flag / tier*）照常显示。GB/T 42195 仍显示（别处做好的官方结果）。PSQI 的分数也先藏起来。 */
var LOCKED_ITEM_CODES = { morse: 1, mmse: 1, mna_sf: 1, ad8: 1, lawton_iadl: 1, psqi: 1 };
async function loadLicenceMaps() {
  if (S._licReady) return;
  var byName = {};
  try { byName = await lockedToolIndex(); } catch (e) { byName = {}; }
  var items = [];
  try { items = await rows("yz_health_items", { select: "code,tool_code" }); } catch (e2) { items = []; }
  var lockedTools = {};
  Object.keys(byName).forEach(function (n) { if (byName[n] && byName[n].code) lockedTools[byName[n].code] = 1; });
  var lockedItems = {};
  Object.keys(LOCKED_ITEM_CODES).forEach(function (c) { lockedItems[c] = 1; });
  items.forEach(function (it) {
    if (!it || !it.code) return;
    if (LOCKED_ITEM_CODES[it.code] || (it.tool_code && (lockedTools[it.tool_code] || LOCKED_ITEM_CODES[it.tool_code]))) lockedItems[it.code] = 1;
    if (it.tool_code === "gbt42195") delete lockedItems[it.code];
  });
  if (lockedItems.gbt42195) delete lockedItems.gbt42195;
  S._lockedByName = byName;
  S._lockedTools = lockedTools;
  S._lockedItems = lockedItems;
  S._licReady = true;
}
function healthRecordLocked(it) {
  if (!it) return false;
  var code = it.item_code || it.tool_code || it.code || "";
  if (code === "gbt42195") return false;
  if (code && S._lockedItems && S._lockedItems[code]) return true;
  if (code && S._lockedTools && S._lockedTools[code]) return true;
  if (code && LOCKED_ITEM_CODES[code]) return true;
  var name = it.name || it.item || "";
  if (name && typeof lockedToolByName === "function" && lockedToolByName(name, S._lockedByName || {})) return true;
  return false;
}
function healthRiskText(it) {
  if (!it) return "暂无等级";
  var keys = ["label", "level", "flag", "tier_plain", "tier_pro", "tier"];
  for (var i = 0; i < keys.length; i++) {
    var v = it[keys[i]];
    if (v == null) continue;
    var s = String(v).replace(/^\s+|\s+$/g, "");
    if (s) return s;
  }
  return "暂无等级";
}
function healthLockedHtml(it) {
  it = it || {};
  return '<b>' + esc(it.name || "") + "</b> " + licenceTag() + " " + esc("原始分需授权") +
    note(esc(healthRiskText(it)) + (it.source_label ? " · " + esc(it.source_label) : "") + (it.date ? " · " + esc(it.date) : ""));
}
function healthCanAdd(site) {
  if (ro() || (site && isFrontDesk(site))) return false;
  if (S.familySide) return true;
  return !!(site && (perm(site, "write_care") || perm(site, "see_records")));
}
function healthCanCheck() {
  if (ro() || S.familySide || isAideViewer()) return false;
  return (S.roles || []).some(function (r) {
    return ["nurse", "supervisor", "physician", "yuanzhang", "zhanzhang", "xiaoyuan_lead", "assessor"].indexOf(r.house_role) >= 0;
  });
}
function healthRest() {
  var r = parse();
  if (r.page === "h") return r.parts.slice(5);
  if (r.page === "home") return r.parts.slice(3);
  return [];
}

function holoHtml(base, systems) {
  var bySys = {};
  var lv = {};
  (systems || []).forEach(function (s) {
    bySys[s.system] = (s.items || []).filter(function (it) { return !healthHideMed(it); });
    lv[s.system] = s.level || sysLevel(bySys[s.system]);
  });
  var spots = BODY_SYS.filter(function (s) { return bySys[s] && bySys[s].length && HOLO_POS[s]; });
  var num = {};
  var n = 1;
  spots.forEach(function (s) { num[s] = n++; });
  var sides = { L: [], R: [] };
  spots.forEach(function (s) {
    var p = HOLO_POS[s];
    sides[p[0] < 50 ? "L" : "R"].push({ s: s, y: p[1] });
  });
  ["L", "R"].forEach(function (k) {
    var a = sides[k].sort(function (x, y) { return x.y - y.y; });
    for (var i = 1; i < a.length; i++) if (a[i].y - a[i - 1].y < 7.5) a[i].y = a[i - 1].y + 7.5;
  });
  var lines = "", chips = "", dots = "";
  ["L", "R"].forEach(function (k) {
    sides[k].forEach(function (o) {
      var s = o.s, p = HOLO_POS[s], L = lv[s], c = HC[L] || HC.ok;
      var x2 = k === "L" ? 29 : 71;
      lines += '<line x1="' + p[0] + '" y1="' + p[1] + '" x2="' + x2 + '" y2="' + o.y + '" stroke="' + c + '"/>';
      chips += '<a class="hchip" style="--hc:' + c + ";top:" + o.y + "%;" + (k === "L" ? "right:71%" : "left:71%") + '" href="' + base + "/sys/" + encodeURIComponent(s) + '"><b>' + num[s] + " " + (TIER_SYM[L] || "") + "</b>" + esc(s) + "</a>";
    });
  });
  spots.forEach(function (s) {
    var p = HOLO_POS[s], L = lv[s], c = HC[L] || HC.ok;
    dots += '<a class="hspot t-' + L + '" style="--hc:' + c + ";left:" + p[0] + "%;top:" + p[1] + '%" aria-label="' + esc(num[s] + " " + s) + '" href="' + base + "/sys/" + encodeURIComponent(s) + '"><span class="hring"></span><span class="hdot">' + num[s] + "</span></a>";
  });
  return '<div class="holo"><div class="holo-fig"><img src="holo-body.webp" alt="' + esc(HOLO_CAP) + '" width="540" height="720" decoding="async">' +
    '<div class="holo-scan" aria-hidden="true"></div><svg class="holo-lead" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + lines + "</svg>" +
    '<span class="holo-tag">' + esc(HOLO_CAP) + '</span><span class="holo-tag holo-tag2">示例数据</span>' + dots + chips + "</div>" +
    '<div class="holo-foot">只显示这个人自己的记录。点一个圆点，看这个系统。</div></div>';
}

function holoSayText(sys) {
  var items = (sys.items || []).filter(function (it) { return !healthHideMed(it); });
  var word = sys.label || (S.familySide ? sys.level_plain : sys.level_pro) || "";
  var text = (sys.show || sys.system) + "：" + word + "。";
  var watch = items.filter(function (it) { return ["high", "mid", "low"].indexOf(it.tier) >= 0; });
  var shown = (watch.length ? watch : items).slice(0, 4);
  if (shown.length) text += "记录有：" + shown.map(function (it) {
    if (healthRecordLocked(it)) return (it.name || "") + " 原始分需授权（" + healthRiskText(it) + "）";
    return it.name + " " + (it.value || "") + (it.unit || "") + "（" + (it.label || "") + "）";
  }).join("；") + "。";
  else text += "这里还没有记录。";
  text += "筛查提示，不是诊断；只做就医协助。";
  return text;
}

async function healthPack(personId) {
  await loadLicenceMaps();
  var holo = await rpc("yz_health_hologram", { person: personId });
  var pillars = await rpc("yz_health_by_pillar", { person: personId });
  return { holo: holo || {}, pillars: pillars || {} };
}

async function healthPage(person, site, base) {
  var id = person && person.id;
  if (!id) return gate("看不到这个人。");
  var rest = healthRest();
  var pack;
  try { pack = await healthPack(id); } catch (e) { return card("健康记录", "<p>" + esc(errText(e)) + "</p>"); }
  var holo = pack.holo;
  var sub = rest[0] || "";
  if (sub === "sys") return healthSys(holo, base, decodeURIComponent(rest[1] || ""));
  if (sub === "pillar") { await loadHealthFiles(id); return healthPillar(pack.pillars, base, decodeURIComponent(rest[1] || "")); }
  if (sub === "add" || sub === "upload") return healthAdd(person, site, base, sub, rest[1] || "");
  var hidden = holo.has_hidden ? card("部分记录未授权", note("还有一些记录，当前这个身份看不到。")) : "";
  var bodyBtns = (holo.systems || []).filter(function (s) { return s.on_body && (s.items || []).some(function (it) { return !healthHideMed(it); }); }).map(function (s) {
    return '<a class="big" href="' + base + "/sys/" + encodeURIComponent(s.system) + '">' + esc(s.show || s.system) + "<small>" + esc(s.label || "") + "</small></a>";
  }).join("");
  var other = (holo.systems || []).filter(function (s) { return !s.on_body; }).map(function (s) {
    var lab = s.label || "暂无记录";
    var href = base + "/sys/" + encodeURIComponent(s.system);
    if (!(s.items || []).length) {
      var pil = pillarForSystem(pack.pillars, s);
      if (pil && pil.n) { lab = pil.n + " 条（在「" + pil.name + "」里）"; href = base + "/pillar/" + encodeURIComponent(pil.code); }
    }
    return '<a class="big" href="' + href + '">' + esc(s.show || s.system) + "<small>" + esc(lab) + "</small></a>";
  }).join("");
  var pillars = (pack.pillars.pillars || []).map(function (p) {
    var n = (p.records || []).filter(function (r) { return !healthHideMed(r); }).length;
    return '<a class="big" href="' + base + "/pillar/" + encodeURIComponent(p.pillar) + '">' + esc(p.name) + "<small>" + n + " 条</small></a>";
  }).join("");
  var add = healthCanAdd(site) ? '<a class="big" href="' + base + '/add">添加一条记录<small>点一项，填一个数</small></a><a class="big" href="' + base + '/upload">上传一份报告<small>照片或文件，和这条记录放在一起</small></a>' : "";
  if (S.lastHealthId) add += btnG("health-hide", "收起我刚加的这一条", ' data-id="' + S.lastHealthId + '"');
  return hidden + card("健康记录", note(esc(holo.label || "筛查提示，不是诊断；只做就医协助")) + note("我的家和每座房子看的是同一份。") + holoHtml(base, holo.systems || [])) +
    card("点一个系统", bodyBtns + other) + card("按支柱看", pillars || note("还没有。")) + (add ? card(site && isAideViewer() ? "记一条：看到的情况" : "记一条", site && isAideViewer() ? note("护工只记看到的情况：吃饭、睡眠、情绪、活动。不写诊断，也不写用药。") + '<a class="big" href="' + base + '/add">记一条看到的情况<small>吃饭、睡眠、情绪、活动</small></a>' : add) : "");
}

function pillarForSystem(block, s) {
  var hit = null;
  ((block && block.pillars) || []).forEach(function (p) {
    if (hit) return;
    if (p.name === s.system || p.name === s.show || (s.system === "心理与情绪" && p.pillar === "stress")) {
      hit = { code: p.pillar, name: p.name, n: (p.records || []).filter(function (r) { return !healthHideMed(r); }).length };
    }
  });
  return hit;
}

function healthSys(holo, base, name) {
  var sys = null;
  (holo.systems || []).forEach(function (s) { if (s.system === name) sys = s; });
  if (!sys) return card("这个系统", note("没有这一项。") + '<a class="big" href="' + base + '">返回健康记录</a>');
  var items = (sys.items || []).filter(function (it) { return !healthHideMed(it); });
  var rows = items.map(function (it) {
    var check = (healthCanCheck() && it.checked === false) ? btn("health-check", "核对通过", ' data-id="' + it.id + '"') : "";
    if (healthRecordLocked(it)) return '<div class="hrec">' + healthLockedHtml(it) + check + "</div>";
    return '<div class="hrec"><span>' + esc(it.name) + ' <span class="hv">' + esc(it.value || "") + esc(it.unit || "") + '</span></span><span class="hw">' + esc(it.label || "") + "</span>" + (it.date ? '<span class="note">' + esc(it.date) + "</span>" : "") + check + "</div>";
  }).join("");
  var src = (sys.sources || []).length ? note("来源已记在每一条上。") : "";
  return card(esc(sys.show || sys.system), '<div class="holo-say">' + esc(holoSayText(sys)) + "</div>" + src + (rows || note("这里还没有记录。")) + '<a class="big" href="' + base + '">返回健康记录</a>');
}

async function loadHealthFiles(personId) {
  S.healthFiles = {};
  var recs = [];
  try { recs = await rows("yz_health_records", { select: "id,media_id", eq: [["person_id", personId]], nulls: ["deleted_at"] }); } catch (e) { recs = []; }
  var ids = recs.filter(function (r) { return r.media_id; }).map(function (r) { return r.media_id; });
  if (!ids.length) return;
  var media = [];
  try { media = await rows("yz_media", { select: "id,storage_path,mime", in: ["id", ids], nulls: ["deleted_at"] }); } catch (e) { media = []; }
  var byId = {};
  for (var i = 0; i < media.length; i++) byId[media[i].id] = await signed("yz-test-media", media[i].storage_path);
  recs.forEach(function (r) { if (r.media_id && byId[r.media_id]) S.healthFiles[r.id] = byId[r.media_id]; });
}

function healthPillar(block, base, code) {
  var pillar = null;
  ((block && block.pillars) || []).forEach(function (p) { if (p.pillar === code) pillar = p; });
  if (!pillar) return card("支柱", note("没有这一项。") + '<a class="big" href="' + base + '">返回健康记录</a>');
  var rows = (pillar.records || []).filter(function (r) { return !healthHideMed(r); }).map(function (r) {
    var file = (S.healthFiles && S.healthFiles[r.id]) ? S.healthFiles[r.id] : "";
    var open = file ? '<p><a class="btn g" target="_blank" rel="noopener" href="' + esc(file) + '">打开这份文件</a></p>'
      : ((r.type === "upload" || r.type === "hospital_doc") ? note("这份文件现在打不开。") : "");
    if (healthRecordLocked(r)) return '<div class="row">' + healthLockedHtml(r) + open + "</div>";
    return '<div class="row"><b>' + esc(r.name) + "</b> " + esc(r.value || "") + esc(r.unit || "") + note(esc(r.label || "") + (r.source_label ? " · " + r.source_label : "") + (r.date ? " · " + r.date : "")) + open + "</div>";
  }).join("");
  return card(esc(pillar.name), note("筛查提示，不是诊断；只做就医协助。") + (rows || note("这一支柱还没有记录。")) + '<a class="big" href="' + base + '">返回健康记录</a>');
}

function healthAdd(person, site, base, kind, code) {
  if (!healthCanAdd(site)) return card("添加记录", note("这个身份只能看。") + '<a class="big" href="' + base + '">返回健康记录</a>');
  if (isAideViewer() && site) return aideObservePage(person, site, base);
  if (kind === "upload") {
    return card("上传一份报告", note("筛查提示，不是诊断；只做就医协助。测试期只传示意图，不传本人照片。") +
      '<label>这份是什么<select id="hu-item">' + HEALTH_ITEMS.map(function (it) { return '<option value="' + it[0] + '">' + it[1] + "</option>"; }).join("") + "</select></label>" +
      '<label>数值（看不清就写「无法识别」）<input id="hu-value" inputmode="decimal"></label>' +
      '<label>选择文件<input id="hu-file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf"></label>' +
      '<p>' + btn("health-upload", "保存", ' data-person="' + person.id + '" data-site="' + esc(site || "") + '"') + "</p>" +
      '<a class="big" href="' + base + '">返回健康记录</a>');
  }
  if (!code) {
    var buttons = HEALTH_ITEMS.map(function (it) {
      return '<a class="big" href="' + base + "/add/" + it[0] + '">' + it[1] + "<small>" + it[2] + "</small></a>";
    }).join("");
    return card("添加一条记录", note("先点要记的一项。") + buttons + '<a class="big" href="' + base + '/upload">改为上传一份报告</a>');
  }
  var item = null;
  HEALTH_ITEMS.forEach(function (it) { if (it[0] === code) item = it; });
  if (!item) return card("添加一条记录", note("没有这一项。") + '<a class="big" href="' + base + '/add">返回上一步</a>');
  return card(item[1], note("填上数值，点保存。看不清就写「无法识别」，不要猜。") +
    '<label>数值（' + item[2] + '）<input id="ha-value" inputmode="decimal"></label>' +
    '<p>' + btn("health-save", "保存", ' data-person="' + person.id + '" data-site="' + esc(site || "") + '" data-code="' + item[0] + '"') + "</p>" +
    '<a class="big" href="' + base + '/add">返回上一步</a>');
}

async function saveHealth(el, withFile) {
  var pid = el.getAttribute("data-person");
  var site = el.getAttribute("data-site") || "";
  var code = withFile ? val("hu-item") : el.getAttribute("data-code");
  var value = withFile ? val("hu-value") : val("ha-value");
  if (!value) return fail("请填写数值。看不清就写「无法识别」。");
  var payload = { person_id: pid, item_code: code, value: value, recorded_on: ymd() };
  /* 我的家 pages pass no house. The database only accepts a record with source "self" when it names the 我的家 house (INS-0005), so name it. Without it the save was refused with no message. */
  payload.site_id = site || "INS-0005";
  if (withFile) {
    var input = document.getElementById("hu-file");
    var file = input && input.files && input.files[0];
    if (!file) return fail("请先选择文件。");
    var mediaId = await healthStoreFile(file, site, pid);
    if (mediaId) payload.media_id = mediaId;
  }
  var id = await rpc("yz_health_add", { payload: payload });
  S.lastHealthId = id;
  ok("已保存");
  var base = site ? ("#/h/" + site + "/p/" + pid + "/health") : ("#/home/" + pid + "/health");
  go(base);
}
async function healthStoreFile(file, site, pid) {
  var map = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };
  if (!map[file.type]) throw new Error("这个文件类型不能传。");
  if (file.size > 25 * 1024 * 1024) throw new Error("文件超过 25 MB。");
  var bucket = site ? "yz-test-media" : "yz-family-media";
  var fid = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now());
  var path = site ? (site + "/person/" + pid + "/" + fid + "." + map[file.type]) : (pid + "/" + fid + "." + map[file.type]);
  var up = await sb.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false });
  if (up.error) throw up.error;
  var ins = site
    ? await sb.from("yz_media").insert({ institution_id: site, person_id: pid, storage_path: path, mime: file.type, size_bytes: file.size, caption: "健康记录示意图", uploaded_by: S.uid }).select("id")
    : await sb.from("yz_family_media").insert({ person_id: pid, storage_path: path, mime: file.type, size_bytes: file.size, caption: "健康记录示意图", uploaded_by: S.uid }).select("id");
  if (ins.error) throw ins.error;
  return ins.data && ins.data[0] && ins.data[0].id;
}

var origHealthAct = onAct;
onAct = async function (act, el) {
  try {
    if (act === "health-save") return await saveHealth(el, false);
    if (act === "health-upload") return await saveHealth(el, true);
    if (act === "health-hide") {
      await rpc("yz_health_hide", { record_id: el.getAttribute("data-id") });
      S.lastHealthId = "";
      ok("已收起");
      render();
      return;
    }
    if (act === "health-check") {
      await rpc("yz_health_check", { record_id: el.getAttribute("data-id") });
      ok("已核对");
      render();
      return;
    }
    return await origHealthAct(act, el);
  } catch (e) { fail(e); }
};

/* 护工「记一条」：只记看到的情况（吃饭、睡眠、情绪、活动）。不写诊断，不写用药。护士在照护记录里能看到每一条。 */
var OBS = [["eating", "吃饭"], ["sleep", "睡眠"], ["mood", "情绪"], ["activity", "活动"]];
function aideObservePage(person, site, base) {
  var btns = OBS.map(function (o) {
    return '<button type="button" class="big" data-act="aide-observe" data-site="' + site + '" data-person="' + person.id + '" data-obs="' + o[1] + '">' + o[1] + "<small>记下看到的" + o[1] + "情况</small></button>";
  }).join("");
  return card("记一条：看到的情况", note("护工只记看到的情况：吃饭、睡眠、情绪、活动。不写诊断，也不写用药。护士能看到每一条。") +
    '<label>哪一类<select id="ob-kind">' + OBS.map(function (o) { return "<option>" + o[1] + "</option>"; }).join("") + "</select></label>" +
    '<label>看到了什么<textarea id="ob-text" placeholder="例如：早饭吃了一碗粥"></textarea></label>' +
    "<p>" + btn("aide-observe-save", "保存", ' data-site="' + site + '" data-person="' + person.id + '"') + "</p>" + btns) +
    '<a class="big" href="' + base + '">返回健康记录</a>';
}
async function saveObservation(site, pid, kind, text) {
  var body = "护工观察 · " + kind + (text ? "：" + text : "");
  var res = await sb.from("yz_entries").insert({ institution_id: site, person_id: pid, kind: "care", body: body,
    data: { observation: kind }, author_id: S.uid, author_role: "care_aide" });
  if (res.error) throw res.error;
}

var prevHealthActR7 = onAct;
onAct = async function (act, el) {
  try {
    if (act === "aide-observe" || act === "aide-observe-save") {
      var kind = act === "aide-observe" ? el.getAttribute("data-obs") : (val("ob-kind") || "吃饭");
      var text = act === "aide-observe" ? "" : val("ob-text");
      if (act === "aide-observe-save" && !text) return fail("请写下看到了什么。");
      await saveObservation(el.getAttribute("data-site"), el.getAttribute("data-person"), kind, text);
      ok("已记下，护士能看到");
      render();
      return;
    }
  } catch (e) { fail(e, "记一条"); return; }
  return prevHealthActR7(act, el);
};
