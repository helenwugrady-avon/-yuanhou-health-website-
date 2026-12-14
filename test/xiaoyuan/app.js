/* 院后健康 · 社区小院居家照护原型（示例数据）
   结构按整合草案 v4。不接新表，不放钥匙，不显示未授权的筛查题目和计分。 */
(function () {
  "use strict";

  var PERSON = "方示范";
  var STORE = "yuanhou-xiaoyuan-state-v1";
  var SES = "yuanhou-session-v1";

  var ROLE_ZH = {
    lead: "平台总负责人", manager: "健康管理师", nurse: "护士", physician: "合作会诊医师",
    dietitian: "营养师", exercise: "运动康复师", counselor: "心理咨询师",
    lifestyle_navigator: "生活管家", care_aide: "护工", clerk: "档案录入员",
    sales: "销售顾问", family: "家人", patient: "本人", director: "院长",
    supervisor: "护理主管", auditor: "审核员"
  };
  var TEAM = { director: 1, supervisor: 1, auditor: 1, lead: 1, manager: 1, nurse: 1, physician: 1, care_aide: 1, dietitian: 1, exercise: 1, counselor: 1, lifestyle_navigator: 1, clerk: 1, sales: 1 };

  var PH = {
    "00a_1": { title: "政府规定的评估表（全套）", need: "如老年人能力评估、长护险失能等级。写明地区和年份。题目、计分和切点只在有出处、并经同意后放进来。官方等级和平台三套分级分开记。" },
    "00a_2": { title: "官方等级对应的照护服务和收费表", need: "每一级对应哪些服务。收费只放内部运营，不上这一页。" },
    "00b_1": { title: "生活方式筛查", need: "已采纳的生活方式筛查，在取得使用许可前不显示题目、选项和计分。这里只留位置。" },
    "00b_2": { title: "ADL/IADL 和衰弱评估工具", need: "工具名、中文版、计分和分级以后按出处补。这一页不自定切点，也不自动算分。" },
    "00b_3": { title: "情绪和认知筛查量表", need: "筛查不等于诊断。抑郁、焦虑等计分在取得许可前不显示。干预内容放在减压支柱，不放在这里。" },
    "00b_4": { title: "居家安全、照护者负担评估工具", need: "工具名和中文版待补。" },
    "00b_5": { title: "睡眠评估工具", need: "工具待按出处放入。这里不显示题目。" },
    "00b_6": { title: "烟酒筛查工具", need: "工具名和中文版待补。这里不显示题目。" },
    "00b_7": { title: "康护风险四色的判定规则", need: "绿、黄、橙、红由康护评估师评、评估师复核。未经同意不自定切点。页面上的颜色是示例，不是算出来的。" },
    "00b_8": { title: "身体年龄（沟通工具，非诊断）", need: "只作沟通，不是诊断。算法和出处待补。" },
    "00c_1": { title: "体检、慢病目录的接入格式", need: "诊断、全面健康风险和用药来自客户自己的医生。平台只记录和对接。" },
    "00d": { title: "以后要加的小格", need: "字母可以往下续。现在是空的，加上去不用改原来的 00a、00b、00c。" },
    "01_1": { title: "营养的公开教育资源和服务项目", need: "文章、视频、食谱、谁来做、在哪做、多久一次。脑食物写在营养，并链到认知·脑健康。" },
    "01a": { title: "营养下还可以加的小格", need: "要拆开时用 01a、01b，不改 01 这一格。" },
    "02_1": { title: "运动的公开教育资源和服务项目", need: "有氧、力量、柔韧、防跌倒、健脑运动。健脑运动和认知支柱互链，不另做一套课。" },
    "03_1": { title: "睡眠的公开教育资源和服务项目", need: "作息和睡眠卫生。服务项目待补。" },
    "04_1": { title: "减压的公开教育资源和服务项目", need: "情绪、压力、正念，以及抑郁、焦虑的科普。严重时走就医协助。不在这里放量表题目或分数。" },
    "05_1": { title: "联结的公开教育资源和服务项目", need: "家人、朋友、社会参与，以及家庭照护支持。" },
    "06_1": { title: "远离有害的公开教育资源和服务项目", need: "戒烟限酒、避开有害暴露。" },
    "07c_1": { title: "认知·脑健康的公开教育资源和服务项目", need: "健脑运动、认知训练、脑健康内容。槽位编号仍等 Muse 定，现在暂用 07c，不占用日常照护的 07。" },
    "SV_1": { title: "七支柱服务目录", need: "每项写清内容、谁提供、频次、在家或各房子能不能做。不必入住。" },
    "SV_2": { title: "从评估到服务建议的规则", need: "须专业人员审核。服务建议不是医疗处方。未经验证不自动计分。现在的建议是手写示例。" },
    "07_1": { title: "日常照护服务标准和家政", need: "服务项目、标准和频次待补。" },
    "08_1": { title: "养老院：本房子怎么做", need: "用到哪些核心条目、在养老院具体怎么做。计划和记录仍跟着人。" },
    "09_1": { title: "社区小院：本房子怎么做", need: "小院只存本房子的做法和链接。人可以不住在这里。" },
    "10_1": { title: "健康驿站和居家：本房子怎么做", need: "教育、指导和居家协调。不做诊疗。" },
    "10_2": { title: "康复理疗、适老化改造", need: "施工、补贴、验收待补。评估记在底座，施工不放进患者页面。" },
    "10_3": { title: "应急", need: "紧急情况按当地预案打电话。平台不等待，也不保证救援。" },
    "OUT_1": { title: "外圈医疗伙伴", need: "合作医院、诊所、社区卫生服务中心、药师。药师不设平台岗位。" },
    "OUT_2": { title: "就医协助三步的做法", need: "建议就医并帮忙准备，确认去了，记下医生意见和下一步。去看了不等于问题解决了。" },
    "OUT_3": { title: "出院回家要带什么", need: "交接清单待补。机构原件留在机构，回家是副本。" },
    "FU_1": { title: "生活方式随访和康护复评的时机", need: "随访默认上门。复评由康护评估师做。频次待补。和医生复诊分开。" },
    "ME_1": { title: "预立医疗照护计划", need: "和代理人连在一起。材料待补。" },
    "ME_2": { title: "法律科普、防诈骗", need: "放在联结和资源区。内容待补。" },
    "ME_3": { title: "本人随时间变化的简图", need: "给本人看的简单样子先用颜色、一句话和下一步。图还待补。" },
    "RS_1": { title: "私人资源的样式", need: "个人评估说明、个人计划、复评说明。只给本人和经授权的家人，以及相关团队。" },
    "11_1": { title: "调度、上门护理员", need: "岗位说明待补。药师不在这张岗位表里。" },
    "11_2": { title: "服务包和价格", need: "只在内部运营。这一页不展示价目，也不展示支付能力评分。" }
  };

  var MODULES = {
    nutrition: mod("01", "营养", "多样均衡", "粮食、蔬菜、水果和蛋白质都有一点，按本人的情况来。脑食物写在这一柱，不在认知柱再写一遍。", "对应底座 00b 的生活方式一格。筛查见占位，许可前没有题目。", "例如：这周有三天，正餐里有蔬菜。", { home: "在自己家里按同一份饮食安排准备。", xiaoyuan: "若在小院用餐，用的仍是这个人的安排。", lry: "养老院供餐记下同一份安排，原件在当次服务的地方。", station: "驿站可以做饮食教育，不开饮食医嘱。" }, "本人、家人或营养师记下吃了什么。这不是诊断。", "营养师提出想法，健康管理师一起看，专业人员审核后才成为服务建议。", [{ href: "#m/cognition", t: "认知·脑健康（脑食物在营养，训练在那边）" }, { href: "#m/move", t: "运动" }], "出处待补，见 01_1。", ["01_1", "01a"], "脑食物（例如规律吃蔬菜、豆类和饮水，示例说法）只写在这里，并链到第七支柱。不另建一个脑食物模块。"),
    move: mod("02", "运动", "选适合自己的活动", "能走的人走路，需要坐着做的人坐着做。防跌倒放在这一柱。健脑运动也从这里链到认知，不复制一套课程。", "对应功能与衰弱、生活方式。工具见 00b_2，这里不计分。", "例如：这周有三次室内慢走，累了就停。", { home: "在家里清出一条能走的路。", xiaoyuan: "小院若有活动，用同一个人的目标。", lry: "养老院按同一目标安排，不因为换楼就换目标。", station: "驿站可以教怎么在家做，不代替康复治疗。" }, "谁陪同、做了多久、有没有不舒服，当场记下。", "运动康复师或生活管家陪同。身体不舒服就停，并告诉护士或医生。", [{ href: "#m/cognition", t: "认知·脑健康（健脑运动）" }, { href: "#daily", t: "日常照护" }], "出处待补，见 02_1。", ["02_1"]),
    sleep: mod("03", "睡眠", "规律作息", "尽量在相近的时间睡、相近的时间起。", "睡眠工具见 00b_5，题目不在这里。", "例如：这周有五天，在相近的时间上床。", { home: "在自己的床上按作息。", xiaoyuan: "若白天在小院，晚上仍回自己的作息。", lry: "机构里也记下同一个人的作息目标。", station: "驿站只做作息教育。" }, "本人或家人记下大致睡了多久、夜醒几次。不是睡眠诊断。", "顾问先陪着看。睡眠管理师岗位仍是规划中，不在小院单开岗位。", [{ href: "#m/stress", t: "减压" }], "出处待补，见 03_1。", ["03_1", "00b_5"]),
    stress: mod("04", "减压", "学会放松，需要时找人帮忙", "情绪、压力和正念放在这一柱。抑郁、焦虑等心理健康内容也放这里，不单独再开一根支柱，也不放进认知柱。", "情绪筛查见 00b_3。许可前不显示题目、选项、总分和切点。自报心情、筛查和医生的诊断是三件事。", "例如：感到紧的时候，先做三次慢呼吸，并告诉家人。", { home: "在家里做，家人可以陪。", xiaoyuan: "小院只提供安静的角落和同一份做法。", lry: "机构照护员按同一份做法提醒，不另做诊断。", station: "驿站可以做放松练习的教育。" }, "记下做了哪一种放松、心情是自报的哪一句。不记成分数。", "心理咨询师或健康管理师陪同。严重时走就医协助，由客户自己的医生判断。", [{ href: "#m/connect", t: "联结" }, { href: "#m/cognition", t: "认知·脑健康" }, { href: "#visit", t: "就医协助" }], "科普出处待补，见 04_1。量表不上线。", ["04_1", "00b_3"], "这里可以写一句大白话：心情不好可以找人说。不写问卷，也不写多少分算高。"),
    connect: mod("05", "联结", "常和家人、朋友联系", "家人、朋友和社会参与。家庭承担大部分照护时，照护关系和亲属关系仍分开记。", "居家与支持见 00b 第四格。法律科普见 ME_2。", "例如：这周和家人通一次话，或一起吃一顿饭。", { home: "联系发生在家里或电话里。", xiaoyuan: "小院的活动如果参加，记在这个人的联结记录上。", lry: "探访记在这个人名下，不记成楼的活动就算完成。", station: "驿站可以组织教育活动，参加与否由本人决定。" }, "本人或家人记下和谁联系了。谁能看，按授权。", "生活管家或家人陪同。授权未完成前，这一原型只给示例女儿看方示范。", [{ href: "#m/cognition", t: "认知·脑健康" }, { href: "#m/stress", t: "减压" }, { href: "#family", t: "家人联系" }, { href: "#visit", t: "就医协助（家人常一起去）" }], "出处待补，见 05_1、ME_2。", ["05_1", "ME_2"]),
    avoid: mod("06", "远离有害", "不吸烟、少喝酒、避开有害暴露", "按现在的情况，和顾问一起定一个做得到的目标。不要求所有人同一天做到。", "烟酒工具见 00b_6，题目不显示。", "例如：这周在家里不吸烟。", { home: "家里的环境也算这一柱。", xiaoyuan: "小院公共区域同样避开有害暴露，做法仍跟着人。", lry: "机构规定和这个人的目标分开记，不混成一条。", station: "驿站可以做科普。" }, "本人或家人记下做没做到，不评价人品。", "健康管理师陪同。需要医生判断时走就医协助。", [{ href: "#visit", t: "就医协助" }], "出处待补，见 06_1。", ["06_1", "00b_6"]),
    cognition: mod("07c", "认知·脑健康", "健脑活动", "平台扩展的第七支柱。健脑运动、脑健康内容和认知训练放这里。标准六支柱的名字和编号不变。槽位 07 仍是日常照护，所以这里暂记 07c。", "认知筛查仍在底座 00b 的情绪与认知一格，题目不显示。这一柱只放活动和内容。", "例如：这周有三次，翻相册或做简单分类，每次十几分钟，累了就停。", { home: "在家里做。", xiaoyuan: "小院如果有活动，用同一个人的目标。", lry: "养老院不另建一套认知课，只链到这里。", station: "驿站可以介绍做法，不代替诊疗。" }, "记下做了哪一种、做了多久。", "生活管家、运动康复师或家人陪同。阿尔茨海默等疾病不在这一柱展开，走就医协助，由客户的医生判断。", [{ href: "#m/nutrition", t: "营养（脑食物在那边）" }, { href: "#m/move", t: "运动（健脑运动在那边）" }, { href: "#m/connect", t: "联结" }, { href: "#m/stress", t: "减压" }, { href: "#visit", t: "就医协助（疾病归医疗）" }], "出处待补，见 07c_1。", ["07c_1", "00b_3"], "脑食物不在本页重复。请到营养支柱看，再从那里链回来。"),
    daily: mod("07", "日常照护", "帮忙把一天过完", "洗漱、吃饭、走动、服药提醒这类日常帮忙。家政也先放在这里。", "功能与居家见 00b。工具占位，不计分。", "例如：早餐有人帮忙准备，本人能自己吃的部分自己吃。", { home: "默认在本人家里做。", xiaoyuan: "人如果白天在小院，同一张清单跟着走。", lry: "养老院执行时仍是这个人的清单。", station: "驿站不提供全天照护。" }, "护工打勾确认做了；护士核对需要核对的项目。护工不承担护士的核对。", "护工按清单做。护士核对体征和用药执行。家人可以帮忙并留下家里的记录。", [{ href: "#daily", t: "今日照护" }, { href: "#schedule", t: "排程" }, { href: "#m/move", t: "运动" }], "见 07_1。居家版服务标准待补全文。", ["07_1"]),
    station: mod("10", "健康驿站", "社区里的教育和协调", "社区健康教育、健康指导、居家养老协调、就医协助。不做诊疗，不开药。", "用底座里已经分开记下的结果，驿站不另算一套等级。", "把人送回他自己的六步循环，而不是留在驿站结案。", { home: "协调的结果记回这个人的家。", xiaoyuan: "可以介绍小院的做法，不要求搬进去。", lry: "需要机构床位时只做链接。", station: "教育、指导、协调发生在这里。" }, "记下活动名称和谁参加。不含诊疗记录。", "生活管家或健康管理师。诊所和医院的医生仍在诊所和医院。", [{ href: "#lifestyle", t: "生活方式中心" }, { href: "#resources", t: "公开资源" }, { href: "#visit", t: "就医协助" }], "见 10_1。", ["10_1", "10_2", "10_3"]),
    lry: mod("08", "养老院", "住得近时的一种房子", "养老院是服务可以发生的地方之一。不住在这里，计划也还在。", "评估记在底座，不因为入住就换成另一套分。", "如果人在养老院，目标仍是本人的目标。", { home: "回家后同一份计划继续。", xiaoyuan: "也可以改到小院，不用先办出院手续才能改计划。", lry: "本房子只加这里的具体做法，例如楼层和班次。", station: "教育仍可回驿站。" }, "机构记录原件留在机构。回家给本人和家人的是副本。", "护士、护工、护理主管、院长各做各的。药师不是这里的岗位。", [{ href: "../laorenyuan/index.html", t: "打开已有的养老院版（示例）" }, { href: "#service", t: "服务跟着人走" }], "见 08_1。", ["08_1"]),
    yard: mod("09", "社区小院", "家门口的一种房子", "小院是社区里的小型照护场所。人可以每天来，也可以一次都不来。服务跟着人，不跟着楼。", "用这个人已有的分开记录。小院不另评一套官方等级。", "今天的照护清单在家里和小院用的是同一张。", { home: "默认地点是本人家里。", xiaoyuan: "小院记下当天在这里做了哪几项。", lry: "若后来去养老院，清单仍是这一份。", station: "教育可以在驿站，照护仍按清单。" }, "记下地点，但计划和分级不因为换地点而重算。", "护工、护士、生活管家。调度和上门见 11_1。", [{ href: "#home", t: "回到小院首页" }, { href: "#daily", t: "今日照护" }], "见 09_1。", ["09_1", "11_1"]),
    ledger: mod("账本", "账本和事务", "家脉里的两间房", "账本指向家脉的家庭财务门，院后健康不另建一套账。事务房间先只做提醒和清单。", "不把账本放进健康分级。", "例如：提醒下周要续一份示例文件。不记金额。", { home: "提醒出现在我的家。", xiaoyuan: "小院不看账本。", lry: "机构不看家庭账本。", station: "驿站不看账本。" }, "事务清单：日期和事情。不记录真实金额和账号。", "家人自己记。团队不因照护关系自动看到账本。", [{ href: "#family", t: "家人" }, { href: "#visit", t: "就医和事务提醒" }], "见家脉财务门。支付能力评分只存档，不进服务。", ["11_2", "ME_1"]),
    partners: mod("外圈", "医疗伙伴", "平台外面的人", "医院、诊所、社区卫生服务中心和药师都在外圈。药师不设平台岗位，机构里发药多由护士做。", "临床信息来自客户的医生，记在 00c，不混进四格评分。", "需要看病时走就医协助，不叫转给另一个科室就算完成。", { home: "家人陪同从家里出发。", xiaoyuan: "人在小院时，同样是去自己的医生那里。", lry: "机构可以帮忙准备材料，就诊仍是医生的事。", station: "驿站只协助联系，不诊疗。" }, "记下建议、有没有去、医生怎么说。三件分开的事见就医协助页。", "健康管理师或护士协助。医生的意见由医生说了算。", [{ href: "#visit", t: "就医协助" }, { href: "#meds", t: "用药（来自医生）" }], "见 OUT_1。名单待补，这里不放真实电话。", ["OUT_1", "OUT_2", "OUT_3"])
  };

  function mod(num, name, plain, what, assess, goal, daily, record, who, links, source, phs, extra) {
    return { num: num, name: name, plain: plain, what: what, assess: assess, goal: goal, daily: daily, record: record, who: who, links: links, source: source, ph: phs, extra: extra || "" };
  }

  var RESOURCES = [
    { id: "r01", slot: "01", kind: "public", title: "正餐里怎么把蔬菜放进去（示例短文）", text: "一顿饭里有一点蔬菜就好。这是教育材料，不是饮食处方。" },
    { id: "r01b", slot: "01", kind: "public", title: "脑食物写在营养里（示例）", text: "和认知有关的食物内容只放在营养，并链到第七支柱。这里不另做一套食谱模块。" },
    { id: "r02", slot: "02", kind: "public", title: "在家里慢走的安全提醒（示例）", text: "路要空出来。头晕或胸口不舒服就坐下，并告诉身边的人。" },
    { id: "r03", slot: "03", kind: "public", title: "把上床时间放在相近的钟点（示例）", text: "不要求每个人睡够同一个小时数。" },
    { id: "r04", slot: "04", kind: "public", title: "觉得紧的时候可以先做的一件事（示例）", text: "慢呼吸三次，或者给家人发一句话。这是科普，不是心情测验，也没有分数。" },
    { id: "r05", slot: "05", kind: "public", title: "这周和一个人说上话（示例）", text: "家人参与可以支持目标，不承诺一定更好。" },
    { id: "r05b", slot: "05", kind: "public", title: "防诈骗先记住的一句话（示例）", text: "不把验证码和银行卡交给打电话来的人。全文待补，见 ME_2。" },
    { id: "r06", slot: "06", kind: "public", title: "家里少放烟和酒的一个做法（示例）", text: "按本人现在做得到的一步来，不和别人比。" },
    { id: "r07c", slot: "07c", kind: "public", title: "翻一翻相册（示例活动）", text: "健脑活动的一种。脑食物不在这条里，请看营养资源。" },
    { id: "r07", slot: "07", kind: "public", title: "早晨帮忙的顺序（示例）", text: "先洗漱，再早餐。能自己做的部分留给本人。" },
    { id: "r09", slot: "09", kind: "public", title: "小院不是必须住进来（示例说明）", text: "同一份计划可以在家里做，也可以在小院做。" },
    { id: "rp1", slot: "RS", kind: "private", title: "方示范的个人计划说明（示例）", text: "这周在家里完成三次慢走，蔬菜出现在三顿正餐里。须已审核的服务建议才执行。", from: "示例评估 2026-11-02" },
    { id: "rp2", slot: "RS", kind: "private", title: "给本人看的分级说明（示例）", text: "黄：需要关注。下一步是在家里把这周的活动做完。不是诊断。", from: "示例分级说明" }
  ];

  var CATALOG = [
    { pillar: "营养", what: "上门看一看家里的饭怎么搭配", who: "营养师", freq: "每两周一次（示例）", where: "家、小院、养老院、驿站教育" },
    { pillar: "运动", what: "陪着做适合自己的活动", who: "运动康复师或生活管家", freq: "每周两次（示例）", where: "家或小院" },
    { pillar: "睡眠", what: "一起看作息", who: "健康管理师", freq: "每月一次（示例）", where: "家" },
    { pillar: "减压", what: "放松练习和找人说", who: "心理咨询师或健康管理师", freq: "按需要（示例）", where: "家或安静的房间" },
    { pillar: "联结", what: "安排和家人的联系", who: "生活管家", freq: "每周（示例）", where: "家" },
    { pillar: "远离有害", what: "把一个做得到的目标写下来", who: "健康管理师", freq: "每阶段一次（示例）", where: "家" },
    { pillar: "认知·脑健康", what: "相册或分类活动", who: "生活管家", freq: "每周三次，并进日常清单（示例）", where: "家或小院" },
    { pillar: "日常照护", what: "洗漱、早餐、走动提醒", who: "护工，护士核对", freq: "每天（示例）", where: "默认本人家里" }
  ];

  var DAILY = [
    { id: "wash", time: "07:30", title: "洗漱换衣", who: "护工或家人" },
    { id: "breakfast", time: "08:00", title: "早餐", who: "护工或家人" },
    { id: "walk", time: "09:30", title: "室内慢走", who: "护工", note: "累了就停。头晕或胸口不舒服马上坐下。" },
    { id: "water", time: "10:30", title: "喝水休息", who: "本人或家人" },
    { id: "album", time: "15:00", title: "翻相册或简单分类", who: "家人或生活管家", note: "这是认知支柱的活动，记在同一张每日清单上，不另开模块。" },
    { id: "call", time: "16:00", title: "和家人说几句话", who: "家人" },
    { id: "sleep", time: "20:30", title: "准备睡觉", who: "本人" }
  ];

  var SIX = [
    { n: 1, t: "评估", d: "把已经分开记下的结果看一遍，建立基线。不把四套等级加成一个分。", href: "#framework" },
    { n: 2, t: "和顾问一起定目标", d: "顾问和本人、家人一起写一个做得到的目标。", href: "#steps" },
    { n: 3, t: "与团队制定行动计划", d: "不同岗位一起看，再和本人定计划。多学科团队就是这些岗位一起商量。", href: "#service" },
    { n: 4, t: "记录与陪伴", d: "当天做了什么、谁在场，当场记下。", href: "#daily" },
    { n: 5, t: "顾问反馈 / 医生与团队审阅", d: "顾问回看。医生留在明处。服务建议要有专业人员审核。", href: "#steps" },
    { n: 6, t: "再评估", d: "看个人目标有什么变化，不只看一个指标。然后进入下一轮。", href: "#service" }
  ];

  var NINE = [
    { n: 1, t: "综合评估", out: "基线记录、评估来源", who: "康护评估师。临床信息来自客户的医生。", six: "对应对外第 1 步" },
    { n: 2, t: "需求识别", out: "需求清单、优先顺序", who: "康护评估师复核", six: "对外六步没有单列这一步" },
    { n: 3, t: "共同制定目标", out: "可衡量的个人目标", who: "健康管理师、本人、家人", six: "对应对外第 2 步" },
    { n: 4, t: "个性化服务计划", out: "行动计划、服务内容", who: "多学科团队。生活方式医生把关医学安全，不代替看病。", six: "对应对外第 3 步" },
    { n: 5, t: "资源与责任匹配", out: "谁做、何时、何地", who: "团队", six: "对外六步没有单列" },
    { n: 6, t: "服务执行", out: "服务记录，以及没完成的原因", who: "护士、护工、家人、各专业人员", six: "对应对外第 4 步" },
    { n: 7, t: "监测与反馈", out: "反馈，以及异常怎么处理", who: "健康管理师；评估师复核；医生", six: "对应对外第 5 步" },
    { n: 8, t: "效果评价", out: "个人结果、目标做到哪一步", who: "评估师、健康管理师", six: "对应对外第 6 步的前半" },
    { n: 9, t: "再评估与调整", out: "新版本计划和后面的安排", who: "评估师、健康管理师", six: "对应对外第 6 步的后半" }
  ];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function todayKey() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function session() {
    try {
      var s = JSON.parse(localStorage.getItem(SES) || "null");
      if (s && s.role_key) return s;
    } catch (e) { /* 未登录 */ }
    return null;
  }
  function roleKey() { var s = session(); return s ? s.role_key : ""; }
  function roleName() {
    var s = session();
    if (!s) return "";
    var who = (s.name || "").trim();
    var zh = ROLE_ZH[s.role_key] || s.role_key;
    return who ? (who + " · " + zh) : zh;
  }
  function perms() {
    var k = roleKey();
    var team = !!TEAM[k];
    var patient = k === "patient";
    var family = k === "family";
    var readOnly = k === "auditor" || k === "sales";
    var care = { care_aide: 1, nurse: 1, lifestyle_navigator: 1, manager: 1, lead: 1, director: 1, supervisor: 1, patient: 1, family: 1 };
    return {
      k: k, inn: !!k, team: team, patient: patient, family: family, nine: team,
      priv: team || patient || family, simple: patient, familyView: family, readOnly: readOnly,
      tick: !readOnly && !!care[k],
      schedule: !readOnly && !!{ manager: 1, nurse: 1, lifestyle_navigator: 1, lead: 1, director: 1, supervisor: 1, clerk: 1 }[k],
      message: !readOnly && (patient || family || (team && k !== "sales")),
      link: !readOnly && !!{ manager: 1, nurse: 1, dietitian: 1, exercise: 1, counselor: 1, lifestyle_navigator: 1, lead: 1, director: 1, physician: 1, clerk: 1, supervisor: 1 }[k],
      approve: !readOnly && !!{ physician: 1, lead: 1, director: 1, supervisor: 1 }[k],
      visitSuggest: !readOnly && !!{ manager: 1, nurse: 1, physician: 1, lead: 1, director: 1 }[k],
      visitConfirm: !readOnly && !!{ family: 1, patient: 1, nurse: 1, manager: 1, lead: 1 }[k],
      visitAdvice: !readOnly && !!{ physician: 1, nurse: 1, clerk: 1, lead: 1 }[k],
      medFamily: !readOnly && (patient || family),
      medExec: !readOnly && !!{ nurse: 1, lead: 1, director: 1, supervisor: 1 }[k],
      clinical: team && k !== "care_aide" && k !== "sales" && k !== "lifestyle_navigator",
      reassess: !readOnly && !!{ manager: 1, nurse: 1, lead: 1, director: 1, supervisor: 1 }[k],
      goal: !readOnly && !!{ patient: 1, family: 1, manager: 1, lead: 1 }[k],
      fullGrade: team && k !== "sales"
    };
  }

  function seed() {
    return {
      v: 1,
      place: "home",
      goals: [{ id: "g1", text: "这周在家里慢走三次，累了就停。", by: "示例健康管理师和方示范一起写的" }],
      suggestions: [
        { id: "s1", pillar: "运动", text: "在本人家里，每周三次室内慢走。示例建议，不是从自动计分来的。", status: "待审核", reviewer: "" },
        { id: "s2", pillar: "营养", text: "正餐里安排蔬菜。脑食物不单列服务。示例建议。", status: "待审核", reviewer: "" },
        { id: "s3", pillar: "认知·脑健康", text: "每周三次翻相册，链到运动里的活动时间，不另开一套课。", status: "待审核", reviewer: "" }
      ],
      schedule: [
        { id: "fu1", kind: "followup", title: "生活方式随访", place: "本人家里", when: "2026-12-16 10:00", who: "健康管理师", note: "默认上门。看计划做得怎样，要不要调整。" },
        { id: "doc1", kind: "doctor", title: "医生要求的复诊提醒", place: "示例诊所", when: "2026-12-20 09:00", who: "客户的医生", note: "时间由医生定。平台只提醒本人和家人，并留下结果。这不是生活方式随访。" }
      ],
      daily: {},
      messages: [
        { id: "m1", from: "示例女儿", role: "家人", text: "爸爸今天早餐吃完了，走路时说有一点累，已经坐下休息。", at: "2026-12-14 09:40" }
      ],
      links: [],
      visit: {
        suggested: true,
        reason: "示例：家里记下的血压读数起伏，建议去本人自己的医生那里看看。这不是平台做的诊断。",
        prep: "带上近期用药清单（示例）和想问的两句话。",
        went: false, wentDate: "", wentWhere: "", withFamily: true,
        advice: "", rxNote: "", nextStep: "", returnWhen: "",
        closed: false, closeHow: ""
      },
      reassessment: { date: "", note: "", by: "" },
      meds: [
        { id: "med1", name: "示例药甲（虚构）", dose: "早晨 1 片", source: "客户的医生，2026-10-01 的示例记录", family: {}, exec: {} }
      ],
      stepNote: { 2: "", 5: "示例：顾问看了这一周的慢走，医生尚未另外写意见。" },
      official: { form: "政府评估表（名称和年份待补）", version: "占位", region: "占位", org: "示例评估机构", person: "示例评估人员", date: "2026-11-02", level: "轻度失能（示例）" }
    };
  }
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(STORE) || "null");
      if (d && d.v === 1 && d.visit && d.suggestions) return d;
    } catch (e) { /* 重新示例 */ }
    var s = seed();
    localStorage.setItem(STORE, JSON.stringify(s));
    return s;
  }
  var state = load();
  function save() { localStorage.setItem(STORE, JSON.stringify(state)); }

  function route() {
    var h = (location.hash || "#home").replace(/^#/, "");
    var i = h.indexOf("/");
    if (i < 0) return { page: h || "home", arg: "" };
    return { page: h.slice(0, i), arg: decodeURIComponent(h.slice(i + 1)) };
  }
  function phBox(id, open) {
    var row = PH[id];
    if (!row) return "";
    return '<details class="ph" id="ph-' + esc(id) + '"' + (open ? " open" : "") + "><summary>○ " + esc(id) + " " + esc(row.title) + "</summary><p>" + esc(row.need) + '</p><p class="muted">状态 ○。新材料用下一个编号；新的小格用下一个字母。结构不用改。</p></details>';
  }
  function phList(ids, openId) {
    return ids.map(function (id) { return phBox(id, id === openId); }).join("");
  }
  function placeName(p) {
    return { home: "本人家里", xiaoyuan: "社区小院", station: "健康驿站", lry: "养老院" }[p] || p;
  }
  function moduleHTML(m) {
    var daily = "<ul>" + ["home", "xiaoyuan", "lry", "station"].map(function (k) {
      var label = { home: "在家", xiaoyuan: "在小院", lry: "在养老院", station: "在健康驿站" }[k];
      return "<li><b>" + label + "。</b>" + esc(m.daily[k]) + "</li>";
    }).join("") + "</ul>";
    var links = m.links.map(function (l) { return '<a class="btn ghost" href="' + esc(l.href) + '">' + esc(l.t) + "</a>"; }).join(" ");
    return '<article class="card" data-module="' + esc(m.num) + '"><p class="tag">同一套模块 · ' + esc(m.num) + "</p><h2>" + esc(m.name) + "</h2><p>" + esc(m.plain) + "</p>"
      + sec("1. 是什么", "<p>" + esc(m.what) + "</p>")
      + sec("2. 怎么评估", "<p>" + esc(m.assess) + '</p><p><a href="#framework">到底座看 00a、00b、00c，三处分开。</a></p>')
      + sec("3. 目标与计划", "<p>" + esc(m.goal) + "</p>")
      + sec("4. 日常做法", daily)
      + sec("5. 记录", "<p>" + esc(m.record) + "</p>")
      + sec("6. 资源", '<p>公开教育在资源区，按同一套编号排列。私人资源只在「我的资源」。</p><p><a href="#resources">打开资源区</a></p>')
      + sec("7. 谁负责", "<p>" + esc(m.who) + "</p>")
      + sec("8. 互链", '<p class="row">' + links + "</p>")
      + (m.extra ? sec("补充", "<p>" + esc(m.extra) + "</p>") : "")
      + sec("9. 出处", "<p>" + esc(m.source) + "</p>" + phList(m.ph))
      + "</article>";
  }
  function sec(t, inner) { return '<section class="card"><h2>' + esc(t) + "</h2>" + inner + "</section>"; }

  function gradesHTML(p) {
    if (!p.priv) return '<div class="card"><h2>分级</h2><p>本人和经授权的家人，以及团队，登录后可以看示例分级。公开页面不放这个人的等级。</p><p><a class="btn" href="../index.html?next=xiaoyuan">登录后查看</a></p></div>';
    var risk = '<div class="grade y"><p><span class="dot y"></span><b>康护风险 · 黄</b></p><p>需要关注。照护上有几件事要留意，按计划做就好。</p><p><b>下一步：</b>在家里完成这一周的活动。</p>';
    var ab = '<div class="grade n"><p><b>能力 · L2</b></p><p>大部分事情自己能做，有几项需要人帮一下。</p><p><b>下一步：</b>日常照护按帮忙清单，能自己做的留给本人。</p>';
    var fr = '<div class="grade n"><p><b>衰弱 · 衰弱前期（示例称呼）</b></p><p>活动比以前少一点，还能在家里生活。</p><p><b>下一步：</b>做适合自己的活动，累了就停。</p>';
    if (p.familyView) {
      risk += "<p>给家人多看的一句：黄是康护上的关注，不是医生说的全面健康风险。全面健康风险在临床信息里，来自他自己的医生。</p>";
      ab += "<p>给家人：L2 只描述帮忙的多少，不和官方失能等级相加。</p>";
    }
    if (p.fullGrade) {
      risk += "<p>团队依据（示例，不是切点表）：居家防跌倒和作息两项被评估师标成需要关注。复核人：示例康护评估师，2026-11-03。缺失的项目不当成低风险。</p>";
      ab += "<p>团队：能力等级来自功能记录的示例标注。工具版本见占位 00b_2，本页没有把答案算成分数。</p>";
      fr += "<p>团队：衰弱称呼是示例。判定规则见 00b_7，未经同意不写切点。</p>";
    }
    risk += "</div>"; ab += "</div>"; fr += "</div>";
    var off = '<div class="grade o"><p class="tag">00a 官方等级 · 单独一格</p><p><b>' + esc(state.official.level) + "</b></p><p>这是政府评估那一格的示例等级，用来对照服务。它不和上面三套混成一个分，也不在这一页折算收费。</p>";
    if (p.fullGrade) {
      off += "<ul><li>表名：" + esc(state.official.form) + "</li><li>版本：" + esc(state.official.version) + "</li><li>地区：" + esc(state.official.region) + "</li><li>机构：" + esc(state.official.org) + "</li><li>人员：" + esc(state.official.person) + "</li><li>日期：" + esc(state.official.date) + "</li></ul>";
    }
    off += "</div>";
    return '<div class="card"><h2>' + (p.simple ? "我的情况" : (PERSON + "的分级")) + '</h2><p>四套各记各的。这一页没有总分。</p><div class="grid g2">' + risk + ab + fr + off + "</div>"
      + phBox("00b_7") + phBox("ME_3") + "</div>";
  }

  function navHTML(p, page) {
    var items = [
      ["home", "小院"], ["lifestyle", "生活方式"], ["framework", "底座"], ["pillars", "七支柱"],
      ["steps", "六步"], ["service", "服务"], ["daily", "今日照护"], ["schedule", "排程"],
      ["family", "家人"], ["resources", "资源"], ["visit", "就医协助"], ["grades", "分级"],
      ["meds", "用药"], ["boxes", "占位"]
    ];
    if (p.patient) items = [["home", "今天"], ["grades", "我的情况"], ["steps", "六步"], ["daily", "今日照护"], ["family", "家人"], ["resources", "资源"], ["meds", "用药"], ["visit", "就医"], ["lifestyle", "生活方式"]];
    if (p.nine) items.splice(5, 0, ["nine", "九步"]);
    return items.map(function (it) {
      return '<a href="#' + it[0] + '"' + (page === it[0] ? ' class="on" aria-current="page"' : "") + ">" + esc(it[1]) + "</a>";
    }).join("");
  }

  function render() {
    var p = perms();
    var r = route();
    document.body.classList.toggle("elder", !!p.simple);
    var so = document.getElementById("signout");
    var lg = document.getElementById("login-link");
    so.hidden = !p.inn;
    lg.hidden = !!p.inn;
    document.getElementById("nav").innerHTML = navHTML(p, r.page);
    var banner = "示例数据。品牌是院后健康。小院这一版：服务跟着人走，人可以住在自己家里。";
    if (p.inn) banner += " 现在是「" + roleName() + "」。";
    else banner += " 还没登录。公开页面可以看六步、七支柱和公开资源。";
    if (p.simple) banner += " 这一页用大字，只说颜色、一句话和下一步。";
    document.getElementById("banner").innerHTML = "<b>示例 · 不是真实客户</b><span>" + esc(banner) + "</span>";
    var titles = { home: "社区小院", lifestyle: "生活方式中心", framework: "底座 00a / 00b / 00c", pillars: "七根支柱", steps: "对外六步", nine: "团队九步", service: "生活方式服务", daily: "今日照护", schedule: "排程", family: "家人联系", resources: "资源", visit: "就医协助", grades: "分级", meds: "用药", boxes: "材料占位", m: "模块" };
    document.getElementById("title").textContent = titles[r.page] || "社区小院";
    document.title = (titles[r.page] || "社区小院") + " · 院后健康";
    var html = "";
    if (r.page === "nine" && !p.nine) {
      html = '<div class="card"><h2>九步只在团队端</h2><p>公开页面、本人和家人只看六步。两套不并成一套。</p><p><a class="btn" href="#steps">去看六步</a></p></div>';
    } else html = (VIEW[r.page] || VIEW.home)(p, r.arg);
    document.getElementById("app").innerHTML = html;
  }

  var VIEW = {};
  VIEW.home = function (p) {
    var houses = [
      ["home", "本人家里", "默认在这里。不必为了接受服务而搬去小院或养老院。"],
      ["xiaoyuan", "社区小院", "可以来做事。来不来，计划都还是这个人的。"],
      ["station", "健康驿站", "教育和协调。不做诊疗。"],
      ["lry", "养老院", "另一种房子。记录原件留在机构。"]
    ];
    var h = '<div class="card"><h2>' + PERSON + "</h2><p>人在中间。家脉是亲属关系的来源，我的家是这个人自己的房间。小院、驿站、养老院围在旁边，只是地点。</p>";
    if (!p.priv) h += '<p class="warn">登录后才能看这位示例客户的今日清单、分级和私人资源。家属需本人授权；这一原型里，示例女儿已经授权查看方示范。</p>';
    h += '<div class="grid g4">' + houses.map(function (x) {
      var on = state.place === x[0];
      return '<button type="button" class="tile' + (on ? " on" : "") + '" data-act="place" data-place="' + x[0] + '"' + (p.tick ? "" : " disabled") + '><b>' + (on ? "当前地点 · " : "") + esc(x[1]) + "</b><span class=\"who\">" + esc(x[2]) + "</span></button>";
    }).join("") + "</div>";
    if (!p.tick) h += '<p class="muted">当前身份不能改地点。</p>';
    h += '<p>现在的地点：<b>' + esc(placeName(state.place)) + "</b>。换地点不会清掉目标和记录。</p></div>";
    h += '<a class="door" href="#lifestyle"><span class="ico">🌼</span><span><b>生活方式中心</b><br>主平台这一扇门。进去是七根支柱，再连到底座、日常照护、房子和资源。</span></a>';
    h += '<div class="card"><h2>对外六步</h2><ol class="steps">' + SIX.map(function (s) {
      return '<li><a href="' + s.href + '"><b>' + s.n + ". " + esc(s.t) + "</b><span class=\"who\">" + esc(s.d) + "</span></a></li>";
    }).join("") + "</ol>";
    if (p.nine) h += '<p><a class="btn ghost" href="#nine">团队另看九步（不并进上面六步）</a></p>';
    h += "</div>";
    if (p.priv) {
      var ticks = state.daily[todayKey()] || {};
      var done = DAILY.filter(function (d) { return ticks[d.id]; }).length;
      h += '<div class="card"><h2>今天</h2><p>照护清单完成 ' + done + " / " + DAILY.length + '。<a href="#daily">去打勾</a></p>';
      h += '<p>下次生活方式随访：' + esc(state.schedule.filter(function (s) { return s.kind === "followup"; }).map(function (s) { return s.when + " · " + s.place; }).join("；") || "还没有") + '。<a href="#schedule">排程</a></p>';
      h += '<p>家人留言 ' + state.messages.length + ' 条。<a href="#family">打开</a></p></div>';
    }
    h += '<div class="card"><h2>三件事不要并在一起</h2><ul><li>生活方式随访：看计划做得怎样，默认上门。</li><li>康护复评：康护评估师重新评估。</li><li>医生复诊：医生叫什么时候回去，平台只提醒和记录。</li></ul><p><a href="#visit">就医协助</a></p></div>';
    return h;
  };
  VIEW.lifestyle = function () {
    var keys = ["nutrition", "move", "sleep", "stress", "connect", "avoid", "cognition"];
    return '<div class="card"><h2>一扇门</h2><p>从这里到每一部分。支柱之间用链接，不把同一个模块做两遍。心理健康内容在减压。脑食物在营养。</p></div>'
      + '<div class="grid g2">' + keys.map(function (k) {
        var m = MODULES[k];
        return '<a class="tile" href="#m/' + k + '"><b>' + esc(m.num) + " " + esc(m.name) + "</b><span class=\"who\">" + esc(m.plain) + "</span></a>";
      }).join("") + "</div>"
      + '<div class="card"><h2>这扇门还连到</h2><p class="row"><a class="btn ghost" href="#framework">底座评估</a><a class="btn ghost" href="#m/daily">日常照护</a><a class="btn ghost" href="#m/yard">小院</a><a class="btn ghost" href="#m/station">健康驿站</a><a class="btn ghost" href="#m/lry">养老院</a><a class="btn ghost" href="#resources">资源</a><a class="btn ghost" href="#service">服务怎么走</a></p></div>';
  };
  VIEW.pillars = function () { return VIEW.lifestyle(); };
  VIEW.m = function (p, arg) {
    var m = MODULES[arg];
    if (!m) return '<div class="card"><p>没有这个模块。<a href="#lifestyle">回生活方式中心</a></p></div>';
    return moduleHTML(m);
  };
  VIEW.framework = function (p) {
    var h = '<div class="card"><h2>三处分开记、分开定级</h2><p>00a 官方评估、00b 自有评估、00c 临床健康信息。不把它们加成一个分。以后可以加 00d，不必改这三格。</p></div>';
    h += '<div class="card"><h2>00a 官方评估</h2>';
    if (p.priv) h += "<p>示例记录：" + esc(state.official.level) + "。表名、版本、地区仍是占位。收费不在这一页。</p>";
    else h += "<p>登录后看示例客户的官方等级。公开页只看结构。</p>";
    h += phList(["00a_1", "00a_2"], "00a_1") + "</div>";
    h += '<div class="card"><h2>00b 自有评估 · 四格</h2><div class="grid g2">';
    var cells = [
      ["生活方式", "保留作息和饮食的自报。筛查工具未上线。", "00b_1"],
      ["功能与衰弱", "有一份示例记录在档。工具版本未写入，所以这里不算分。", "00b_2"],
      ["情绪与认知", "自报：这周心情平稳（示例）。这不是筛查分，也不是诊断。", "00b_3"],
      ["居家与支持", "住在自己家里。示例女儿经授权可以看。照护关系另记，不等于亲属关系。", "00b_4"]
    ];
    cells.forEach(function (c) {
      h += "<section class=\"grade n\"><h3>" + esc(c[0]) + "</h3><p>" + (p.priv ? esc(c[1]) : "登录后看这一格的示例记录。") + "</p>" + phBox(c[2]) + "</section>";
    });
    h += "</div>" + phList(["00b_5", "00b_6", "00b_7", "00b_8"]) + "</div>";
    h += '<div class="card"><h2>00c 临床健康信息</h2>';
    if (p.clinical) h += "<p>示例：医生记录「血压偏高」，2026-10-01。全面健康风险以这位医生的话为准：继续现有治疗，平台不另做评估。用药见用药页。</p>";
    else if (p.priv && !p.clinical) h += "<p>" + (p.family || p.patient ? "诊断和全面健康风险来自本人的医生，不在这一格展开。上面的分级是分开给本人和家人看的。" : "这一岗不看临床明细。用药执行和分级仍可按本岗权限在别的页看到该看的部分。") + "</p>";
    else h += "<p>临床诊断、全面健康风险和用药来自客户的医生。公开页不放内容。</p>";
    h += phBox("00c_1") + "</div>";
    h += '<div class="card"><h2>00d 预留</h2>' + phBox("00d", true) + "</div>";
    h += gradesHTML(p);
    return h;
  };
  VIEW.grades = function (p) { return gradesHTML(p); };
  VIEW.steps = function (p) {
    var h = '<div class="card"><h2>对外只放这六步</h2><p>个人这一圈就是这六步。紧急情况按当地办法打电话，不等平台。</p><ol class="steps">';
    SIX.forEach(function (s) {
      h += '<li><div class="box"><b>' + s.n + ". " + esc(s.t) + "</b><p>" + esc(s.d) + '</p><p><a href="' + s.href + '">打开相关的一页</a></p>';
      if (s.n === 2) {
        h += "<p>现在的目标：</p><ul>" + state.goals.map(function (g) { return "<li>" + esc(g.text) + "<br><span class=\"who\">" + esc(g.by) + "</span></li>"; }).join("") + "</ul>";
        if (p.goal) h += '<label class="f">再加上一条目标<input id="goal-text" type="text" placeholder="用大白话写一件做得到的事"></label><button type="button" class="btn" data-act="goal">写下</button>';
      }
      if (s.n === 5) {
        h += "<p>" + esc(state.stepNote[5] || "") + "</p>";
        if (p.goal) h += '<label class="f">顾问或团队的一句反馈<input id="note5" type="text"></label><button type="button" class="btn" data-act="step5">记下</button>';
      }
      if (s.n === 6) h += "<p>复评看目标变了没有。下面这条是分开的康护复评，不是医生复诊。</p>";
      h += "</div></li>";
    });
    h += "</ol></div>";
    if (p.nine) h += '<p><a class="btn ghost" href="#nine">团队端的九步在另一页</a></p>';
    return h;
  };
  VIEW.nine = function (p) {
    var h = '<div class="card"><h2>对内九步</h2><p>只在团队端。不并进对外六步，编号也不改。身份与授权、急症分流放在这九步之前，不占编号。</p>';
    h += "<table><thead><tr><th>九步</th><th>产出</th><th>谁</th><th>和六步</th></tr></thead><tbody>";
    NINE.forEach(function (s) {
      h += "<tr><td><b>" + s.n + ". " + esc(s.t) + "</b></td><td>" + esc(s.out) + "</td><td>" + esc(s.who) + "</td><td>" + esc(s.six) + "</td></tr>";
    });
    h += '</tbody></table><p class="muted">六步和九步的逐字对照，还等对照原文。这一页先按草案里的两列表。</p></div>';
    if (p.readOnly) h += '<p class="warn">这一岗只能看，不能改记录。</p>';
    return h;
  };
  VIEW.service = function (p) {
    var h = '<div class="card"><h2>服务跟着人走</h2><ol><li>先看评估（00a、00b；健康记录要本人同意）</li><li>再看七支柱的服务建议（专业人员审核，不是医疗处方）</li><li>再看服务目录</li><li>再选地点：家里或任何一栋房子，不必搬进去</li><li>然后做，并做生活方式随访（默认上门）</li><li>然后复评、再调整</li></ol><p><a href="#framework">1. 去看评估</a></p></div>';
    h += '<div class="card"><h2>2. 七支柱服务建议</h2><p class="warn">这不是医疗处方。诊断和用药以客户自己的医生为准。下面是手写示例，不是自动计分。</p>';
    state.suggestions.forEach(function (s) {
      h += '<div class="check"><div><b>' + esc(s.pillar) + "</b><p>" + esc(s.text) + "</p><p>" + (s.status === "已审核" ? '<span class="ok">已审核 · ' + esc(s.reviewer) + "</span>" : '<span class="tag">待专业人员审核</span>') + "</p>";
      if (p.approve && s.status !== "已审核") h += '<button type="button" class="btn" data-act="approve" data-id="' + esc(s.id) + '">审核通过</button>';
      h += "</div></div>";
    });
    h += phBox("SV_2") + "</div>";
    h += '<div class="card"><h2>3. 服务目录</h2><table><thead><tr><th>支柱</th><th>内容</th><th>谁</th><th>多久</th><th>可以在哪</th></tr></thead><tbody>';
    CATALOG.forEach(function (c) {
      h += "<tr><td>" + esc(c.pillar) + "</td><td>" + esc(c.what) + "</td><td>" + esc(c.who) + "</td><td>" + esc(c.freq) + "</td><td>" + esc(c.where) + "</td></tr>";
    });
    h += "</tbody></table>";
    if (p.k === "sales" || p.k === "lead") h += '<p class="warn">价格和服务包只在内部运营。这一页故意不写价目，也不写支付能力。</p>';
    h += phBox("SV_1") + phBox("11_2") + "</div>";
    h += '<div class="card"><h2>4. 地点</h2><p>当前：<b>' + esc(placeName(state.place)) + "</b></p><div class=\"row\">";
    ["home", "xiaoyuan", "station", "lry"].forEach(function (id) {
      h += '<button type="button" class="btn ghost" data-act="place" data-place="' + id + '"' + (p.tick ? "" : " disabled") + ">" + esc(placeName(id)) + "</button>";
    });
    h += "</div></div>";
    h += '<div class="card"><h2>5. 生活方式随访</h2><p>默认上门，看计划做得怎样。这不是医生复诊，也不是康护复评。</p><p><a class="btn" href="#schedule">去排一次上门</a></p>' + phBox("FU_1") + "</div>";
    h += '<div class="card"><h2>6. 复评</h2>' + reassessForm(p) + "</div>";
    return h;
  };
  function reassessForm(p) {
    var x = state.reassessment || { date: "", note: "", by: "" };
    var h = "<p>康护复评由康护评估师做。看个人目标有什么变化。这里不计算新的分数。</p>";
    if (x.note) h += '<p class="ok">已记下：' + esc(x.date || "未填日期") + " · " + esc(x.by) + " · " + esc(x.note) + "</p>";
    if (p.reassess) {
      h += '<label class="f">日期<input id="re-date" type="date" value="' + esc(x.date) + '"></label>';
      h += '<label class="f">目标有什么变化<textarea id="re-note" placeholder="用大白话，不要写分数">' + esc(x.note) + "</textarea></label>";
      h += '<button type="button" class="btn" data-act="reassess">记下这次复评</button>';
    } else h += '<p class="muted">这一岗不能写复评。</p>';
    return h;
  }
  VIEW.daily = function (p) {
    var day = todayKey();
    var ticks = state.daily[day] || {};
    var h = '<div class="card"><h2>' + esc(day) + " · " + esc(placeName(state.place)) + '</h2><p>同一张清单跟着人。地点变了，项目还在。</p><p class="err">紧急情况先打电话。头晕、气短、胸口不舒服或跌倒，马上停下并联系身边的人。</p>';
    DAILY.forEach(function (item) {
      var t = ticks[item.id];
      h += '<div class="check"><div><b>' + esc(item.time) + " " + esc(item.title) + "</b><p class=\"who\">" + esc(item.who) + (item.note ? " · " + esc(item.note) : "") + "</p>";
      if (t) h += '<p class="ok">已做 · ' + esc(t.by) + "</p>";
      if (p.tick) h += '<button type="button" class="btn" data-act="tick" data-id="' + esc(item.id) + '">' + (t ? "取消打勾" : "打勾") + "</button>";
      h += "</div></div>";
    });
    if (!p.inn) h += '<p class="warn">登录后才能打勾。护工可以确认，护士负责该核对的项目，本人和家人也可以记下家里做的。</p>';
    if (p.readOnly) h += '<p class="warn">这一岗只能看。</p>';
    h += phBox("07_1") + "</div>";
    return h;
  };
  VIEW.schedule = function (p) {
    var h = '<div class="card"><h2>排程</h2><p>三种记录分开放，不共用一个「完成」。</p>';
    var groups = [["followup", "生活方式随访"], ["reassess", "康护复评"], ["doctor", "医生复诊提醒"], ["care", "日常上门"]];
    groups.forEach(function (g) {
      var rows = state.schedule.filter(function (s) { return s.kind === g[0]; });
      h += "<h3>" + esc(g[1]) + "</h3>";
      if (!rows.length) h += '<p class="muted">还没有。</p>';
      rows.forEach(function (s) {
        h += "<p><b>" + esc(s.when) + "</b> · " + esc(s.place) + " · " + esc(s.who) + "<br>" + esc(s.title) + "<br><span class=\"who\">" + esc(s.note) + "</span></p>";
      });
    });
    if (p.schedule) {
      h += '<h3>加一条生活方式随访（默认上门）</h3>';
      h += '<label class="f">日期<input id="sch-date" type="date"></label><label class="f">时间<input id="sch-time" type="time" value="10:00"></label>';
      h += '<label class="f">地点<select id="sch-place"><option value="本人家里">本人家里（默认）</option><option value="社区小院">社区小院</option><option value="健康驿站">健康驿站</option><option value="养老院">养老院</option></select></label>';
      h += '<label class="f">要看什么<input id="sch-note" type="text" placeholder="例如：看慢走做到了没有"></label>';
      h += '<button type="button" class="btn" data-act="schedule">加上这次随访</button>';
    }
    if (p.visitAdvice || p.k === "physician") {
      h += '<h3>医生叫回来的复诊（只提醒和记录）</h3>';
      h += '<label class="f">医生说的日期<input id="doc-date" type="date"></label><label class="f">地点<input id="doc-where" type="text" value="示例诊所"></label>';
      h += '<button type="button" class="btn" data-act="doctor">记下复诊提醒</button>';
    }
    h += phBox("FU_1") + "</div>";
    return h;
  };
  VIEW.family = function (p) {
    var h = '<div class="card"><h2>我的家 · 家人</h2><p>家脉是亲属关系。照护关系另外记。这一原型只有方示范和他的示例女儿，女儿已授权查看。</p>';
    state.messages.forEach(function (m) {
      h += '<div class="check"><div><b>' + esc(m.from) + "</b> · " + esc(m.role) + '<p>' + esc(m.text) + '</p><p class="who">' + esc(m.at) + "</p></div></div>";
    });
    if (p.message) {
      h += '<label class="f">写给对方<textarea id="msg" placeholder="不写真实病情。示例就说今天吃饭和活动。"></textarea></label>';
      h += '<button type="button" class="btn" data-act="message">发出</button>';
    } else h += '<p class="muted">登录后，本人、家人和照护团队可以留言。销售顾问不进这条。</p>';
    h += '<p><a href="#m/ledger">账本和事务（不进健康分级）</a></p>' + phBox("ME_1") + "</div>";
    return h;
  };
  VIEW.resources = function (p) {
    var pubs = RESOURCES.filter(function (r) { return r.kind === "public"; }).sort(function (a, b) { return a.slot < b.slot ? -1 : 1; });
    var h = '<div class="card"><h2>资源区</h2><p>单独一页，不放进患者档案里面。分类和全站一样：支柱、日常照护、房子、就医协助。</p><h3>公开教育资源</h3><p class="who">谁都能看，不用登录。不含个人信息。</p>';
    pubs.forEach(function (r) {
      h += '<article class="check"><div><span class="tag">' + esc(r.slot) + '</span> <b>' + esc(r.title) + "</b><p>" + esc(r.text) + "</p></div></article>";
    });
    h += "</div>";
    h += '<div class="card"><h2>我的资源</h2>';
    if (!p.priv) h += "<p>私人资源只给本人、经授权的家人，以及相关团队。请登录示例账号。</p>";
    else {
      h += "<p>下面含个人信息，所以只在登录后出现。</p>";
      RESOURCES.filter(function (r) { return r.kind === "private"; }).forEach(function (r) {
        h += '<article class="check"><div><span class="tag">私人</span> <b>' + esc(r.title) + "</b><p>" + esc(r.text) + '</p><p class="who">' + esc(r.from) + "</p></div></article>";
      });
      state.links.forEach(function (l) {
        var src = null;
        RESOURCES.forEach(function (r) { if (r.id === l.resourceId) src = r; });
        h += '<article class="check"><div><span class="tag">团队链给方示范</span> <b>' + esc(src ? src.title : l.resourceId) + "</b><p>原因：" + esc(l.why) + "</p><p class=\"who\">" + esc(l.by) + " · " + esc(l.at) + " · 来自 " + esc(l.assessment || "未填评估") + "。原资源仍在公开区，没有被改掉。</p></div></article>";
      });
      if (p.link) {
        var opts = pubs.map(function (r) { return '<option value="' + esc(r.id) + '">' + esc(r.slot) + " " + esc(r.title) + "</option>"; }).join("");
        h += '<h3>把一条公开资源链给方示范</h3><label class="f">哪一条<select id="link-id">' + opts + '</select></label><label class="f">为什么<input id="link-why" type="text" placeholder="例如：和这周的慢走目标有关"></label><label class="f">来自哪次评估<input id="link-as" type="text" value="示例评估 2026-11-02"></label><button type="button" class="btn" data-act="link">链给这位客户</button>';
      }
    }
    h += phBox("RS_1") + "</div>";
    return h;
  };
  VIEW.visit = function (p) {
    var v = state.visit;
    var h = '<div class="card"><h2>就医协助</h2><p>家人多半陪着去诊所或医院。平台做三步。去看了，不等于问题解决了。</p>';
    h += '<div class="check"><div><b>1. 建议去，并帮忙准备</b><p>' + esc(v.reason) + "</p><p>准备：" + esc(v.prep) + "</p>";
    if (!v.suggested && p.visitSuggest) h += '<button type="button" class="btn" data-act="visit-suggest">写下建议</button>';
    else h += '<p class="ok">已建议。还没有办完。</p>';
    h += "</div></div>";
    h += '<div class="check"><div><b>2. 确认去了没有</b>';
    if (v.went) h += '<p class="ok">已去 · ' + esc(v.wentDate) + " · " + esc(v.wentWhere) + (v.withFamily ? " · 家人陪同" : "") + "</p><p>去过了，仍然不算问题解决。</p>";
    else {
      h += "<p>还没有确认去看。</p>";
      if (p.visitConfirm) h += '<label class="f">日期<input id="went-date" type="date"></label><label class="f">哪里<input id="went-where" type="text" placeholder="示例诊所或示例医院"></label><button type="button" class="btn" data-act="visit-went">确认去了</button>';
    }
    h += "</div></div>";
    h += '<div class="check"><div><b>3. 记下医生的意见和下一步</b>';
    if (v.advice) h += "<p>" + esc(v.advice) + "</p><p>药：" + esc(v.rxNote || "未记") + "</p><p>下一步：" + esc(v.nextStep || "未记") + "</p><p>医生说的复诊：" + esc(v.returnWhen || "未记") + "</p>";
    if (p.visitAdvice) {
      h += '<label class="f">医生怎么说<textarea id="advice">' + esc(v.advice) + '</textarea></label><label class="f">开了什么药（示例，来自医生）<input id="rx" type="text" value="' + esc(v.rxNote) + '"></label><label class="f">下一步<input id="next" type="text" value="' + esc(v.nextStep) + '"></label><label class="f">医生要什么时候再来<input id="ret" type="text" placeholder="例如 2026-12-20" value="' + esc(v.returnWhen) + '"></label><button type="button" class="btn" data-act="visit-advice">记下意见</button>';
    }
    h += "</div></div>";
    if (v.closed) h += '<p class="ok">这件事记成办完。方式：' + esc(v.closeHow) + "</p>";
    else {
      h += '<p class="warn">现在还没办完。只有记下医生意见，或者本人、家人决定不去并写下原因，才算办完。</p>';
      if (p.visitAdvice && v.advice) h += '<button type="button" class="btn" data-act="visit-close" data-how="advice">意见已记下，办完</button>';
      if (p.visitConfirm) h += '<label class="f">如果决定不去，写下原因<input id="decline" type="text"></label><button type="button" class="btn ghost" data-act="visit-close" data-how="decline">决定不去</button>';
    }
    h += phBox("OUT_2") + "</div>";
    h += '<div class="card"><h2>另外三件，互不相等</h2><div class="grid g3"><section><h3>生活方式随访</h3><p>默认上门。<a href="#schedule">去排程</a></p></section><section><h3>康护复评</h3>' + reassessForm(p) + '</section><section><h3>医生复诊</h3><p>由医生定时间。上面第 3 步如果写了日期，只是提醒，不会自动变成随访或复评。</p><p>' + esc(v.returnWhen || "还没有复诊日期") + "</p></section></div></div>";
    return h;
  };
  VIEW.meds = function (p) {
    if (!p.priv) return '<div class="card"><h2>用药</h2><p>用药来自客户的医生。登录后看示例清单。公开页不放。</p></div>';
    if (!p.clinical && p.k === "sales") return '<div class="card"><h2>用药</h2><p>销售顾问不看用药明细。</p></div>';
    var day = todayKey();
    var h = '<div class="card"><h2>用药（示例）</h2><p>医生写的是一份。家里打勾是家人的依从记录。上门或机构执行是另一份。三份可以对照，不能当成同一件事。</p>';
    if (!p.clinical && (p.k === "care_aide" || p.k === "lifestyle_navigator")) h += '<p class="warn">这一岗不改医生的清单，也不能核对临床明细。</p>';
    state.meds.forEach(function (m) {
      h += '<div class="check"><div><b>' + esc(m.name) + "</b><p>" + esc(m.dose) + "</p><p class=\"who\">来源：" + esc(m.source) + "</p>";
      if (m.family[day]) h += '<p class="ok">家里今日已打勾 · ' + esc(m.family[day]) + "</p>";
      if (p.medFamily) h += '<button type="button" class="btn" data-act="med-family" data-id="' + esc(m.id) + '">家里打勾</button> ';
      if (m.exec[day]) h += '<p class="ok">机构或上门执行 · ' + esc(m.exec[day]) + "</p>";
      if (p.medExec) h += '<button type="button" class="btn ghost" data-act="med-exec" data-id="' + esc(m.id) + '">记下执行</button>';
      h += "</div></div>";
    });
    h += phBox("00c_1") + "</div>";
    return h;
  };
  VIEW.boxes = function () {
    var ids = Object.keys(PH);
    return '<div class="card"><h2>没有材料的格子都是 ○</h2><p>编号来自材料需求表。点开可以看还缺什么。加上 00d 或 01a 这种新格，也不用改别的编号。</p>'
      + ids.map(function (id) { return phBox(id, id === "00a_1"); }).join("") + "</div>";
  };

  function val(id) { var el = document.getElementById(id); return el ? String(el.value || "").trim() : ""; }
  function onClick(e) {
    var t = e.target.closest("[data-act]");
    if (!t) return;
    var act = t.getAttribute("data-act");
    var p = perms();
    if (act === "place" && p.tick) { state.place = t.getAttribute("data-place"); save(); render(); return; }
    if (act === "tick" && p.tick) {
      var day = todayKey();
      state.daily[day] = state.daily[day] || {};
      var id = t.getAttribute("data-id");
      if (state.daily[day][id]) delete state.daily[day][id];
      else state.daily[day][id] = { by: roleName() || "示例", at: new Date().toISOString() };
      save(); render(); return;
    }
    if (act === "goal" && p.goal) {
      var text = val("goal-text");
      if (text) { state.goals.push({ id: "g" + Date.now(), text: text, by: roleName() }); save(); }
      render(); return;
    }
    if (act === "step5" && p.goal) { state.stepNote[5] = val("note5") || state.stepNote[5]; save(); render(); return; }
    if (act === "approve" && p.approve) {
      state.suggestions.forEach(function (s) { if (s.id === t.getAttribute("data-id")) { s.status = "已审核"; s.reviewer = roleName(); } });
      save(); render(); return;
    }
    if (act === "schedule" && p.schedule) {
      var when = (val("sch-date") || todayKey()) + " " + (val("sch-time") || "10:00");
      state.schedule.push({ id: "fu" + Date.now(), kind: "followup", title: "生活方式随访", place: val("sch-place") || "本人家里", when: when, who: roleName(), note: val("sch-note") || "上门看计划做得怎样。" });
      save(); render(); return;
    }
    if (act === "doctor" && (p.visitAdvice || p.k === "physician")) {
      state.schedule.push({ id: "doc" + Date.now(), kind: "doctor", title: "医生要求的复诊提醒", place: val("doc-where") || "示例诊所", when: val("doc-date") || "待医生确定", who: "客户的医生", note: "平台只提醒和记录。" });
      save(); render(); return;
    }
    if (act === "reassess" && p.reassess) {
      state.reassessment = { date: val("re-date"), note: val("re-note"), by: roleName() + "（康护复评）" };
      save(); render(); return;
    }
    if (act === "message" && p.message) {
      var msg = val("msg");
      if (msg) state.messages.push({ id: "m" + Date.now(), from: roleName(), role: ROLE_ZH[p.k] || "", text: msg, at: todayKey() });
      save(); render(); return;
    }
    if (act === "link" && p.link) {
      var why = val("link-why");
      if (!why) return;
      state.links.push({ resourceId: val("link-id"), why: why, assessment: val("link-as"), by: roleName(), at: todayKey() });
      save(); render(); return;
    }
    if (act === "visit-went" && p.visitConfirm) {
      state.visit.went = true; state.visit.wentDate = val("went-date") || todayKey(); state.visit.wentWhere = val("went-where") || "示例诊所"; state.visit.closed = false;
      save(); render(); return;
    }
    if (act === "visit-advice" && p.visitAdvice) {
      state.visit.advice = val("advice"); state.visit.rxNote = val("rx"); state.visit.nextStep = val("next"); state.visit.returnWhen = val("ret");
      if (state.visit.returnWhen) {
        state.schedule.push({ id: "doc" + Date.now(), kind: "doctor", title: "医生要求的复诊提醒", place: state.visit.wentWhere || "示例诊所", when: state.visit.returnWhen, who: "客户的医生", note: "从就医协助第 3 步记下。不是随访。" });
      }
      save(); render(); return;
    }
    if (act === "visit-close") {
      var how = t.getAttribute("data-how");
      if (how === "advice" && p.visitAdvice && state.visit.advice) { state.visit.closed = true; state.visit.closeHow = "已记下医生意见"; }
      if (how === "decline" && p.visitConfirm) {
        var whyD = val("decline");
        if (!whyD) return;
        state.visit.closed = true; state.visit.closeHow = "本人或家人决定不去：" + whyD;
      }
      save(); render(); return;
    }
    if (act === "med-family" && p.medFamily) {
      var idf = t.getAttribute("data-id");
      state.meds.forEach(function (m) { if (m.id === idf) m.family[todayKey()] = roleName(); });
      save(); render(); return;
    }
    if (act === "med-exec" && p.medExec) {
      var ide = t.getAttribute("data-id");
      state.meds.forEach(function (m) { if (m.id === ide) m.exec[todayKey()] = roleName(); });
      save(); render();
    }
  }

  document.getElementById("app").addEventListener("click", onClick);
  document.getElementById("signout").addEventListener("click", function () {
    localStorage.removeItem(SES);
    location.href = "../index.html";
  });
  window.addEventListener("hashchange", render);
  render();
  window.XY = { perms: perms, session: session, state: function () { return state; } };
})();
