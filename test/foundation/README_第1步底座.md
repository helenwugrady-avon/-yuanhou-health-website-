# 第1步 底座（生活方式健康城 · 第一批建设）Step 1 foundation

依据：综合稿 v4 第六、九节；Helen 2026-12-12 20:00（美东）批准开始建设。全部示例数据。

## 做了什么
- **统一编号**：人编号（yh_persons，和登录账号 yh_accounts 分开）、机构编号（yh_institutions）、身份对照（yh_person_identities：主站患者号、养老院老人号 → 同一个人编号）、员工所属机构（yh_staff_memberships）、服务关系（yh_service_relationships，起止日期）。
- **授权**（yh_consents）：谁能开谁的哪间房、到何时；可撤回；撤回后不能改回，也删不掉（历史保留）。
- **审计**（yh_audit_log）：授权、服务关系、录入的每次增改删自动留痕（含旧值新值）；页面打开某人的房间用 yh_open_room()，允许和拒绝都留痕。审计日志不能手写。
- **身份冲突**：yh_find_identity_conflicts()（平台负责人、审核员可用）找出同一外部身份挂在两个人编号上的情况；已放一条示例冲突。
- **后台权限**：entries 表改为按人、按机构、按授权的 RLS；录入人由数据库自动填成登录的人；只有护士、护理主管、医生能加药（家属、健康管理师、护工被后台拒绝）。匿名访问看不到任何人和录入。
- **测试账号**也成了真正的数据库账号（<登录名>@test.yuanhou.local，密码仍是 Demo1234），岗位保存在 yh_accounts，用户自己改不了。
- **两个问题修好**：(a) 家属在主站和养老院页面都连同一个人（family1 → PER-0001 示例客户 · 方示范；养老院页面说明 TA 不在本院入住）；(b) 主站「录入人」锁定为登录的人，家属等不能加药（页面和后台都拦）。
- 养老院家属小结的用药行加上「餐后 / 睡前」，两行「晚药」能分清（是否显示真实药名仍等 Helen 定）。
- **首页**：生活方式健康城（示例）动态城市图——中间是会发光的生活方式中心和六根支柱，四家机构是大图标，光线流向中心；「我的家」五间房；一个循环；三种用法；大字列表。每个图标都能点进去（养老院→养老院版；其余→登录或「即将开放（示例）」页）。不用「数字孪生」，不承诺疗效，不说 24 小时看护或自动医生建议。

## 测试
- 后台反向测试：`node test/foundation/negative.test.mjs` → 41/41 通过。
- 真人测试：director、supervisor、auditor、manager、nurse、physician1、care_aide、family1、patient 逐个登录，打开首页、今日、药、患者、预警和养老院页面。

## English summary
Step 1 adds shared person/institution IDs separate from login accounts, service relationships, revocable consents, an insert-only audit log, identity-conflict detection, and server-side RLS on the main site's entries (entered-by forced to the signed-in user; only nurse/supervisor/physician can add medications). Test accounts now get real Supabase sessions. Family1 is the same person (PER-0001) on the main site and the nursing-home page. The front page gets an animated, clickable city map from combined draft v4. Backend negative tests: 41/41 pass.
