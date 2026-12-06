# Gazpacho 代码对照审查报告

日期：2026-12-06。审查对象：三个番茄钟开源仓库 + 一个只读参考。准绳：随附的《Gazpacho MVP 规格书》（gazpacho-mvp-spec-2026-12-06.md）。

更新：2026-12-06 用户决定不 fork，从零重写（要看起来是自己起的新项目），许可证改回 MIT。本报告已按重写定版改过，fork 相关建议全部作废；逐项对照和避坑点是重写依据，避坑清单见规格书的“从零重写避坑清单”一节。

审查方法：只读代码，不运行、不构建、不安装依赖。体积数字是商店上架包的第三方记录（本次未构建验证）。Marinara New 是闭源产品，Jakub 的暂停 bug 无法直接验证，只能从这三个开源仓库的代码里找同类缺陷（见“暂停/恢复 bug 到底在哪”一节）。

## 结论先行

| 仓库 | 结论 | 一句话理由 |
| --- | --- | --- |
| schmich/marinara（原版） | 只能参考 | MV2、2023 年后停更、定时靠常驻后台页的 setTimeout；功能清单和历史导出设计值得参考，代码不能直接上架 |
| vintageplayer/marinara（MV3 移植版） | 别碰，不要以它为起点 | MV3 但没有 alarms 权限，定时靠 1 秒 setInterval，worker 一睡就停；resume 抛错后直接 stop，等于是会丢计时器的版本 |
| Ksenofanex/enhanced-marinara（最新后代） | 参考实现，照着写 | 唯一把 MV3 定时做对的：chrome.alarms + 唤醒对账 + 暂停恢复已修复 + 有测试；右键菜单、噪音、完成页、37 个 MP3 不要带进来 |
| samueljun/tomato-clock | 只看不抄 | 权限和定时设计恰好就是规格书要的样子，但 LICENSE.txt 是 GPL-3.0，只看不动手 |

**定版：从零重写，不 fork。** 计时器核心是这三个仓库里最难写对的部分，enhanced 已经把坑踩完了（它的代码注释里逐条写着修的是哪个线上故障）；重写时照着它的行为写，别把这些 bug 重新引入一遍。规格书里的避坑清单就是按它整理的。

**许可证**：从零重写，许可证自己定，规格书定的是 MIT（见“许可证红线”一节）。enhanced 自己的 BSD-3-Clause 只有 fork 它时才需要保留，重写不触发。

---

## 逐仓库审查

### 1. schmich/marinara（原版）——只能参考

- **版本与状态**：Manifest V2，`package/manifest.json` 仍是 `manifest_version: 2`；最后一次改动 2023-05-28；2026-01-19 从商店下架。构建用 Vue CLI 4.5 + Ruby + make，明确写着“目前只为 Mac 配置”，node-sass 已是淘汰依赖，新机器上构建很可能直接失败。
- **许可证**：`LICENSE` 是 MIT，Copyright (c) 2015 Chris Schmich。README 带 Pomodoro® 商标声明（Francesco Cirillo 所有），Gazpacho 照抄这个写法就行。
- **权限**：alarms、contextMenus、storage、notifications。没有 tabs、没有 offscreen（MV2 不需要）。但多了规格书禁用的 contextMenus。
- **计时引擎**：`src/background/Timer.js` 的流逝时间是按时间戳算的（`checkpointElapsed + (Date.now() - checkpointStartAt)`），数学上是对的；但**阶段到期靠 `setTimeout`**，而 setTimeout 只有在常驻后台页活着时才有效。MV2 靠 `"persistent": true` 的后台页撑着，MV3 没有常驻后台页，这套机制直接作废。`src/background/Alarms.js` 里的 chrome.alarms 只用来做“每天定时自动开始”，没用来做阶段到期。
- **暂停/恢复**：`pause()` 把已流逝时间累进 `checkpointElapsed`，`resume()` 用剩余时间重设 timeout，逻辑干净，**代码里没有跳 0 分钟、误算完成块的路径**。但这份正确性是 MV2 常驻页给的，搬不走。
- **工具栏徽章**：`src/background/Observers.js` 的 BadgeObserver 用 `Math.round(remaining / 60)`，四舍五入会在每分钟边界上下错 1 分钟；暂停时显示 `—`。颜色是 `#bb0000` / `#11aa11`。
- **历史和统计**：`src/background/History.js` 是三个仓库里设计最讲究的一个：RLE 压缩后存 `chrome.storage.local`，有 `toCSV()` 导出和 `merge()` 导入，日/周/月统计 + 日均/周均/月均 + 按日分组。**CSV 导出是原版就有的功能**，不是后人加的。弱点：读到损坏数据直接抛错，没有容错。
- **提示音**：`src/Sounds.js` 列了 25 种提示音 + 12 种 tick 音，全部是 `package/audio/` 里的 MP3 文件（47 个，哈希文件名），用 AudioContext 解码播放。不是 WebAudio 生成。
- **设置**：`src/background/main.js` 里设置存在 **`chrome.storage.sync`**，是三个仓库里唯一默认同步设置的 MV2 原版；默认值 focus 25 / 短休息 5 / 长休息 15 / 长休息间隔 4。还有“每天定时自动开始”（autostart），规格书没要。
- **弹窗**：没有弹窗。点工具栏图标直接启停（`chrome.browserAction.onClicked`），倒计时在独立的 countdown 页和徽章上。没有 manifest `commands`，没有键盘快捷键。
- **值得借鉴的**：功能清单、历史存储格式（时间戳分钟数 + RLE 时长/时区）、CSV 导出格式、设置同步的思路、声音清单、商标声明写法。
- **别照搬的**：整个计时器实现（MV2）、构建方式、Vue 2 + moment + d3 的技术栈。

### 2. vintageplayer/marinara（MV3 移植版）——别碰，不要以它为起点

- **版本与状态**：Manifest V3，v1.0.7，2025-09-15 后无更新，商店 919 用户。React 18 + TypeScript + Tailwind。`package.json` 的 test 脚本是 `echo 'No tests configured yet'`，**零测试**。
- **许可证**：`LICENSE` 文件是 MIT，但版权行写的是 Copyright (c) 2018 Tomofumi Chiba（疑似从别处复制的模板，不是作者本人）。README 明确致谢 Schmich 的原版，署名没问题。
- **权限**：storage、contextMenus、notifications、tabs、offscreen。**没有 alarms**，却多了规格书禁用的 tabs 和 contextMenus。tabs 是因为 `background.ts` 里用 `chrome.tabs.query` 关 phaseComplete 完成页。
- **计时引擎**：`src/background/core/pomodoro-timer.ts` 用 `endTime = Date.now() + 时长` 存结束时间戳，剩余时间每次现算，数学是对的；但**阶段到期和徽章刷新全靠 1 秒 `setInterval`**，没有任何 chrome.alarms。MV3 的 service worker 约 30 秒无操作就被回收，setInterval 跟着死。worker 睡过整个阶段也不会醒，计时器表面上冻住，闹钟不响，直到下次有什么事唤醒 worker 才补结算。这是三个仓库里最严重的架构缺陷，也是规格书“绝不漂移”直接否决的方案。
- **暂停/恢复**：`pause()` 算出剩余秒数存下来，`resume()` 用剩余时间重算 endTime，看着是对的；但有两个真缺陷：
  - `resume()` 在状态不对时抛 `TimerError`，而统一错误处理 `handleError()` 会调 `stop()` 再抛错。一次误触的恢复会把好好的已暂停计时器整个清掉。enhanced 的代码注释里明确写着修的就是这个（“timer disappears on resume”）。
  - `pause()` 没有清掉 interval，靠下一次 tick 自己发现已暂停才停。
  - `updateState()` 是先通知徽章/右键菜单，最后才写存储，worker 在中间被回收就会丢状态。enhanced 把顺序反过来了（先持久化再通知）。
- **工具栏徽章**：`src/background/ui/extension-badge.ts` 用 `Math.ceil(remainingTime / 60)`，24:53 显示 25m，59 秒里有 59 秒和弹窗对不上；暂停显示 `-`；颜色是纯红 `#ff0000` / 纯绿 `#00ff00`，白字在纯绿上对比度只有 1.4:1，基本看不清。
- **历史和统计**：`src/background/core/pomodoro-history.ts` 功能全：日/周/月统计、CSV 导出（`createCsvData`）、JSON 导出（`createExportData`）、导入合并（`mergeHistory`）、去重。但有三个已知的统计 bug，都在 enhanced 里修掉了：月统计只比 `getMonth()` 不比年份（2024 年 3 月会算进 2026 年 3 月）；去重只删时间戳不改时长/时区数组，导致之后全错位；同一分钟内的两个真实会话会被当成重复丢掉。`history-storage.ts` 读到损坏数据返回空历史，等于静默清空。
- **提示音**：`public/audio/` 里 37 个 MP3（和 enhanced 同一份清单），经 offscreen 文档播放。另有白/粉/棕噪音服务（`services/noise-service.ts`），规格书明确不要。
- **设置**：存在 `chrome.storage.local`，**不同步**。默认值和原版一致。没有键盘快捷键（manifest 无 commands）。没有弹窗，点图标直接启停，和原版一样。
- **体积**：商店上架包约 734 KiB。依赖里同时有 echarts、recharts、@observablehq/plot 三个图表库 + date-fns + radix，明显偏重。
- **值得借鉴的**：基本没有。唯一价值是当反面教材，以及和 enhanced 做 diff，看哪些 bug 是怎么修的。
- **别照搬的**：计时器核心、权限清单、徽章算法、统计实现。

### 3. Ksenofanex/enhanced-marinara（最新后代）——参考实现，照着写

- **版本与状态**：Manifest V3，v1.2.2，2026-11-28 还在更新，商店 88 用户。React 18 + TypeScript + Tailwind + webpack。**有真正的 jest 测试**：`timer-alarms`、`timer-utils`、`pomodoro-cycle`、`pomodoro-history`、`pomodoro-settings`、`history-roundtrip`、`popup-view`、`date-utils` 等 8 组测试文件。README 有完整的 Lineage 一节，写明源自两个 MIT 项目，另有 `THIRD_PARTY_LICENSES.md` 和 `ATTRIBUTION.md`，署名做得最规范。
- **许可证**：**注意——它自己的 `LICENSE` 是 BSD-3-Clause**，Copyright (c) 2026 Burak Kadir Er，`package.json` 也是 BSD-3-Clause。商店描述说的“源自两个 MIT 项目”指的是两个祖先，不是它自己。只有 fork 它才需要保留 BSD 条款（版权声明 + 条件 + 免责声明，不拿作者名字背书）；重写不触发。
- **权限**：alarms、storage、contextMenus、notifications、offscreen。规格书要的四个全有，**只多了一个 contextMenus**，删掉右键菜单模块就干净了。没有 tabs（完成页改用“记 tab id 再关”的方式，不用 query 权限）。
- **计时引擎**：三个仓库里唯一做对的。`src/background/core/timer-alarms.ts` 用两个 chrome.alarms：阶段结束闹钟（`when: endTime`，worker 睡死也能被唤醒）和徽章刷新闹钟（1 分钟周期，**锚定在徽章数字真正变化的那一刻**，不是从阶段开始每 30 秒瞎打）；`pomodoro-timer.ts` 的 `reconcileRunningPhase()` 在 worker 唤醒后拿墙钟对账，到期了就补结算；最后 90 秒再加一个 `setTimeout` 做毫秒级精确收尾（注释写明这只是精度优化，闹钟才是兜底）。`ready` 门保证任何入口都先读完存储再动手，修掉了“worker 刚醒拿着默认状态把运行中的计时器清掉”的 bug。
- **暂停/恢复**：`pause()` 存剩余秒数并清闹钟；`resume()` 重算 endTime 并重设闹钟；**状态不对时直接返回，不抛错**，修掉了 vintageplayer 的“恢复时计时器消失”问题。注释里逐条写着修的是哪个故障，包括“暂停过夜后周期计数串到第二天”“长休息在 3 个番茄后就出现”等。
- **完成去重**：`completeAndStop()` 把“计数 +1”和“停表”合成一次持久化写操作，并用 `phaseEndTime` 做持久化幂等键。注释写明之前两次写操作之间 worker 被回收会导致一次会话记两次、长休息提前出现。`addCompletedSession()` 用 phaseEndTime 做幂等键，不再按分钟去重（同一分钟的两个真会话不再被丢）。
- **工具栏徽章**：`src/background/ui/extension-badge.ts` 是三个仓库里最好的：向下取整 + 明确的 `<1m`、读时钟不读快照、开场先画设定时长再切到时钟值、颜色换成 Tailwind red-700 `#b91c1c` / green-700 `#15803d`（白字对比度 6.5:1 / 5.0:1）。
- **历史和统计**：`src/background/core/pomodoro-history.ts` 在 vintageplayer 的功能上修了统计口径：按 `YYYY-MM-DD` 日键比较（修掉跨年月统计 bug）、CSV 里日期和时间统一用会话本地时间（之前混用 UTC 日期 + 本地时间）、去重时连带修时长/时区数组、按日分组从 O(天×会话) 改成单次遍历。导出 CSV + JSON + 导入都在 `src/options/HistoryExportImport.tsx` 接了按钮。数据仍在 `chrome.storage.local`，导出是唯一备份。
- **提示音**：37 个 MP3 经 offscreen 文档播放（`services/offscreen-audio-manager.ts` 的管道写得很好，并发建文档有竞态保护）。但文件本身是问题：见“许可证红线”。
- **设置**：存在 `chrome.storage.local`，**不同步**（和 vintageplayer 一样）。校验做得细：时长 clamp 到 1–1440 分钟，长休息间隔 ≤24。默认值 focus 25 / 短休息 5 / 长休息 15 / 间隔 4；通知音默认 bell/chime（vintageplayer 默认是 null，装完是静音的）。
- **弹窗**：三个仓库里唯一有弹窗的（`src/popup/Popup.tsx` + `use-countdown.ts`）。倒计时每次渲染都从 `endTime` 现算，弹窗重开也不会显示停掉的数字。带环形进度、阶段页签、今日完成数、距长休息还差几个番茄。功能比规格书要的多，瘦身后可用。
- **键盘快捷键**：manifest 有 4 个 commands（启停、开始专注、停止、打开历史），三个仓库里唯一有快捷键的。
- **体积**：商店上架包约 756 KiB，规格书 1MB 以内是通过的，但大头是 37 个 MP3 + React。依赖里有 recharts + d3-array/scale/selection/time + date-fns，热力图和图表是体积来源之一。
- **值得借鉴的**：计时器核心的行为（timer-alarms.ts、pomodoro-timer.ts、timer-utils.ts、pomodoro-cycle.ts）、徽章实现、历史实现 + 导出导入 UI、设置校验、弹窗倒计时逻辑、键盘快捷键、测试覆盖的范围。
- **不要带进来的**：见“不要带进重写的东西”一节。

### 4. samueljun/tomato-clock——只看不抄

按任务要求只看结构和权限，没有复制任何代码。

- **版本与状态**：v7.8.0，Manifest V3，TypeScript + webextension-polyfill，Chrome/Firefox/Edge 三端同一代码。2026-11-15 还在更新，商店约 9 千用户、4.5 分。有 vitest 测试（timer、badge、sound、notifications 等）。
- **权限**：`webpack.config.js` 里写死：基础三项 notifications、storage、alarms，Chrome/Edge 再加 offscreen。**恰好就是规格书的四个权限**，反向证明规格书的权限清单是够用的。
- **计时设计**：`src/background/timer.ts` 是时间戳计时（`scheduledTime = Date.now() + 时长`），阶段到期用两个闹钟：结束前 25 秒的唤醒闹钟（醒来后用 setTimeout 精确收尾）+ 到点兜底闹钟；徽章 1 分钟一刷。暂停存剩余毫秒、恢复重算 scheduledTime，逻辑干净。设置存在 `storage.sync`（带 local 兜底），注释还写了同步容量上限（约 100KB、每项 8KB）；历史存在 local（`timeline.switchStorageFromSyncToLocal` 会把旧数据从 sync 迁到 local）。
- **声音**：`src/assets/sounds/` 里 6 个 MP3 + 支持用户自传音频，同样经 offscreen 文档播放。
- **许可证**：`LICENSE.txt` 是 GPL-3.0 全文（`package.json` 里写的 ISC 是错的，以 LICENSE.txt 为准）。**GPL 是 copyleft，抄了代码 Gazpacho 就得改 GPL。** 只看不动手。
- **体积**：商店上架包约 2.32MB（bootstrap + jQuery + chart.js + moment + core-js），**超过规格书 1MB 的预算**，这也是不能当底座的原因之一。
- **值得借鉴的**：权限清单的佐证、闹钟“唤醒 + 兜底”双保险的思路、设置 sync / 历史 local 的分工。

---

## 四个重点问题

### 暂停/恢复 bug 到底在哪

先说诚实结论：**Jakub 那个 bug（暂停 5 分钟回来直接跳 0 分钟、还算成一个已完成的专注块），在三个仓库的代码里都没有找到字面复现的路径。** 这个 bug 是报在闭源的 Marinara New 身上的，那份代码看不到，静态审查只能找同类缺陷。找到的同类缺陷如下：

- **vintageplayer 有真缺陷，而且就是暂停/恢复附近的**。`resume()` 在状态不对时抛错，统一错误处理接着调 `stop()`，等于一次误触的恢复会把已暂停的计时器整个清掉。enhanced 的注释写明修的就是这个（“timer disappears on resume”）。另外 `pause()` 不清 interval、`updateState()` 先通知后写存储，worker 在中间被回收都会丢状态。
- **schmich 的暂停/恢复本身是对的**，但正确性建立在 MV2 常驻后台页上，MV3 下没有这个前提。
- **enhanced 把上面这些全修了**：恢复时状态不对直接返回不抛错、所有入口先等 `ready` 再读存储、先持久化再通知、完成时单次写操作 + phaseEndTime 幂等键，并且有测试覆盖。它的注释里逐条写着修的是哪个线上故障，是三个仓库里唯一能证明自己修过这类 bug 的。
- 结论：暂停/恢复这一项照 enhanced 的行为写；照 vintageplayer 的写等于把已知缺陷搬进来。

### 时间戳计时谁做对了、谁没做

| 仓库 | 剩余时间算法 | 到期触发 | 睡眠/挂起后 |
| --- | --- | --- | --- |
| schmich | 时间戳（checkpointElapsed + Date.now() 差） | setTimeout（常驻后台页） | MV2 下没事；MV3 下 setTimeout 跟 worker 一起死 |
| vintageplayer | 时间戳（endTime − Date.now()） | 1 秒 setInterval，无 alarms | worker 睡过整个阶段也不会醒，闹钟不响，徽章冻住 |
| enhanced | 时间戳（同上） | chrome.alarms（阶段结束 + 徽章刷新）+ 唤醒后墙钟对账 + 最后 90 秒 setTimeout 精确收尾 | 到期闹钟会唤醒 worker 补结算 |
| tomato-clock（参考） | 时间戳（scheduledTime） | 结束前 25 秒唤醒闹钟 + 到点兜底闹钟 | 同样靠闹钟唤醒，思路一致 |

只有 enhanced 和 tomato-clock 的做法符合规格书“存 endTime，浏览器挂起、电脑睡眠都不丢时间”。vintageplayer 的数学是对的、调度是错的，这是它最致命的一点。

### 权限对照（规格书：alarms、storage、notifications、offscreen）

| 仓库 | alarms | storage | notifications | offscreen | 多余的 | 缺的 |
| --- | --- | --- | --- | --- | --- | --- |
| schmich（MV2） | ✓ | ✓ | ✓ | 不需要 | contextMenus | —（MV2 语境） |
| vintageplayer | **✗ 没有** | ✓ | ✓ | ✓ | contextMenus、tabs | alarms |
| enhanced | ✓ | ✓ | ✓ | ✓ | contextMenus | — |
| tomato-clock（参考） | ✓ | ✓ | ✓ | ✓ | — | — |

enhanced 只需删 contextMenus 就干净；vintageplayer 缺 alarms、多 tabs，权限上就不合格。

### 体积对照（规格书：安装包 < 1MB）

| 仓库 | 商店上架包 | 主要体积来源 | 结论 |
| --- | --- | --- | --- |
| schmich | 未量测（本次没构建） | 47 个 MP3 + Vue 2 打包 | 音频文件是大头 |
| vintageplayer | 约 734 KiB | 37 个 MP3 + React + echarts/recharts/plot | 通过，但三个图表库是浪费 |
| enhanced | 约 756 KiB | 37 个 MP3 + React + recharts/d3 | 通过，但 MP3 和图表库占大头 |
| tomato-clock（参考） | 约 2.32MB | bootstrap + jQuery + chart.js + moment + core-js | 超标 |

重写时不放 MP3、不用 React/图表库，1MB 预算会很宽松。

---

## 对照表：MVP 规格书 11 项功能

| # | MVP 功能 | 参考哪个仓库 | 注意什么 | 备注 |
| --- | --- | --- | --- | --- |
| 1 | 25/5/15 循环，可全自定义 | enhanced 的 settings 结构 + 校验（时长 1–1440 分钟、长休息间隔 ≤24） | 无，默认值就是 25/5/15/4 | 照规格书写 |
| 2 | 工具栏徽章倒计时 | enhanced 的 `ui/extension-badge.ts`（向下取整 + `<1m` + 读时钟 + 开场画设定时长 + 对比度合格的颜色） | 无 | 照规格书写 |
| 3 | 时间戳计时，绝不漂移 | enhanced 的 `timer-alarms.ts` + `pomodoro-timer.ts`（双闹钟 + 唤醒对账 + 90 秒精确收尾） | 无 | 照规格书写 |
| 4 | 暂停/恢复可靠 | enhanced 的 pause/resume（不抛错、等 ready、清闹钟） | 无；vintageplayer 的版本是反面教材，别碰 | 照规格书写 |
| 5 | 历史统计免费可导出 | enhanced 的 `pomodoro-history.ts` + `history-storage.ts` + `HistoryExportImport.tsx`（CSV + JSON + 导入） | 无；注意历史只在 local，导出是唯一备份 | 照规格书写 |
| 6 | tick 声 + 提示音 | 参考 offscreen 播放的管道设计（`offscreen-audio-manager.ts` 的思路），不要音频文件 | 不要音频文件，用 WebAudio 振荡器生成 tick 和提示音 | 音效本身自己写 |
| 7 | 桌面通知 | enhanced 的 `completion-notifications.ts` | 不要 phaseComplete 整页，只留桌面通知 | 照规格书写 |
| 8 | 键盘快捷键 | enhanced 的 manifest commands（4 个） | 无；vintageplayer 和 schmich 没有 | 照规格书写 |
| 9 | 自动开始下一阶段 | 三仓库都没有 | — | **自己写**：加一个设置项，默认关；完成处理里调 `start(nextType)` |
| 10 | 设置同步（storage.sync） | 思路来自 schmich（设置放 sync）和 tomato-clock（sync 优先、local 兜底） | 设置放 `storage.sync`（enhanced 用的是 local，别跟着它）；历史继续放 local | 照规格书写 |
| 11 | 极简弹窗 | 参考 enhanced 的 `Popup.tsx` + `use-countdown.ts` + `popup-view.ts` 的倒计时逻辑 | 只做大倒计时、开始/暂停/重置、循环圆点、今日完成数，别照搬它的阶段页签 | UI 布局自己改 |

---

## 不要带进重写的东西

下面这些是 enhanced 里有的、但规格书不要的东西，重写时别带进来：

1. **右键菜单**：不要 `contextMenus` 权限，也不要右键菜单模块（enhanced 里的 `managers/context-menu-manager.ts`、`ui/context-menu-ids.ts`、`ui/context-menu-items.ts`、`ui/context-menu.ts`）。这是权限清单干净的前提。
2. **37 个 MP3**：enhanced 的 `public/audio/` 里 37 个音频文件别带进来；提示音用 WebAudio 生成。顺带躲开 CC BY-NC 的授权麻烦（见下节）。
3. **白/粉/棕噪音**：不要环境音（enhanced 的 `services/noise-service.ts`），规格书明确不要。
4. **完成页（phaseComplete）**：不要开整页（enhanced 的 `managers/completion-tabs.ts`、`phaseComplete.html`、`src/phaseCompletion/`），只留桌面通知。
5. **图表重依赖**：不要 recharts + d3-array/scale/selection/time（enhanced 里是给热力图和统计图用的），规格书只要日/周计数，不需要图表库。date-fns 可以用，或者换成 Intl API 再省一点。
6. **调试日志**：调试日志别写进存储或发到任何地方（enhanced 的 `services/debug-logger.ts` 只写 console，没问题）。

## 许可证红线

- **schmich（MIT，2015 Chris Schmich）**：MIT 允许复制，留版权声明和许可证全文。README 里的 Pomodoro® 商标声明照抄写法就行。
- **vintageplayer（LICENSE 文件是 MIT，但版权行写着 2018 Tomofumi Chiba）**：文件本身是 MIT；版权行疑似复制粘贴错误，引用时保留原样别动它。
- **enhanced（BSD-3-Clause，2026 Burak Kadir Er）**：它的祖先是 MIT，它自己是 BSD-3-Clause。**只有 fork 它才需要保留 BSD 条款**（版权声明 + 条件 + 免责声明，不得拿作者名字背书）。从零重写不触发这一条，Gazpacho 按规格书用 MIT。README 里致谢参考过它就行。
- **tomato-clock（GPL-3.0）**：`LICENSE.txt` 是 GPL 全文（`package.json` 里写的 ISC 是错的）。**只能看不能抄**：抄了任何代码，Gazpacho 就得改 GPL。本报告没有复制它的一行代码。
- **37 个 MP3 的授权是独立的地雷**：`ATTRIBUTION.md` 逐文件列了来源，其中 glass-ping 和 stopwatch tick/tock 是 CC BY-NC（非商业），bike-horn 是 CC Sampling Plus 1.0。删 MP3、改 WebAudio 生成，这个问题直接消失；如果坚持留 MP3，BY-NC 的几个文件在商业化时会卡住。
- **致谢怎么做**：README 写一个致谢小节，写清参考过哪些项目、各自什么许可证。Marinara New 被骂偷代码，就是因为它谁都没提；老实署名本身就是差异化。
- **商标**：Pomodoro® 是 Francesco Cirillo 的注册商标，三个仓库都在 README 和商店描述里放了免责声明。Gazpacho 照做。“Gazpacho”本身是通用食物词，没有商标问题。

## 动手建议

**起点：新建仓库，从零写。** enhanced 是对照用的参考实现，不是底座；vintageplayer 别碰。

按顺序：

1. **建库 + 品牌**：仓库名 Gazpacho，manifest 的 name 写 `Gazpacho — Pomodoro Timer`，图标换成番茄汤碗（别用 Marinara 的番茄图标），README 按规格书的商店文案写番茄汤的故事、“永不做的事”和参考致谢。
2. **许可证先定**：MIT。
3. **先写计时核心**：照规格书避坑清单第 1–3、7 条（时间戳 + 双闹钟 + 唤醒对账 + 最后 90 秒精确收尾；暂停/恢复不抛错；完成单次写 + phaseEndTime 幂等键；ready 门）。enhanced 的 `timer-alarms.ts`、`pomodoro-timer.ts` 是对照用的行为参考，理解思路后自己写，别复制。
4. **再写徽章、历史、设置、弹窗**：照对照表逐项写；徽章按 enhanced 的行为（向下取整 + `<1m` + 对比度颜色）；历史按日键 + CSV/JSON 导出；设置放 sync、历史放 local。
5. **声音**：WebAudio 振荡器生成 tick 和提示音（几十行），不放音频文件。
6. **加一个设置项**：自动开始下一阶段，默认关。
7. **写测试**：照 enhanced 的 8 组 jest 测试覆盖的范围给自己写测试（计时、闹钟、周期、历史、设置、导出、弹窗、日期工具），至少覆盖暂停恢复和唤醒对账。
8. **跑规格书的测试清单**：暂停 5 分钟恢复、合盖睡眠 30 分钟、关弹窗、重启浏览器、改系统时间、安装包 < 1MB、权限只剩四项、导出 CSV/JSON 恢复。全部通过再上架。

重写等于把 enhanced 已修的 bug 重新踩一遍，避坑清单就是防这个的，写的时候逐条对。

## 附录：审查过的文件路径

下面是各仓库内的相对路径，仓库地址附在每节标题里，你本地直接按地址 clone 就可以。

**schmich/marinara**（https://github.com/schmich/marinara）：`package/manifest.json`、`package.json`、`LICENSE`、`README.md`、`src/background/Timer.js`、`src/background/Alarms.js`、`src/background/History.js`、`src/background/Settings.js`、`src/background/Observers.js`（前 80 行）、`src/background/main.js`、`src/Sounds.js`、`package/audio/`（47 个 MP3）。

**vintageplayer/marinara**（https://github.com/vintageplayer/marinara）：`public/manifest.json`、`package.json`、`LICENSE`、`README.md`（前 60 行）、`ATTRIBUTION.md`、`src/background/background.ts`、`src/background/core/pomodoro-timer.ts`、`src/background/core/timer-utils.ts`、`src/background/core/pomodoro-settings.ts`（前 100 行）、`src/background/core/pomodoro-history.ts`、`src/background/managers/badge-manager.ts`、`src/background/managers/history-storage.ts`、`src/background/managers/settings-manager.ts`（前 80 行）、`src/background/ui/extension-badge.ts`、`public/audio/`（37 个 MP3）。

**Ksenofanex/enhanced-marinara**（https://github.com/Ksenofanex/enhanced-marinara）：`public/manifest.json`、`package.json`、`LICENSE`、`README.md`（前 60 行）、`ATTRIBUTION.md`、`src/background/background.ts`（前 80 行）、`src/background/core/pomodoro-timer.ts`、`src/background/core/timer-alarms.ts`、`src/background/core/timer-alarms.test.ts`（前 50 行）、`src/background/core/timer-utils.ts`、`src/background/core/pomodoro-settings.ts`（前 100 行）、`src/background/core/pomodoro-history.ts`、`src/background/managers/badge-manager.ts`、`src/background/managers/history-storage.ts`、`src/background/managers/settings-manager.ts`（前 80 行）、`src/background/managers/completion-handler.ts`、`src/background/ui/extension-badge.ts`、`src/background/services/audio-service.ts`（前 60 行）、`src/background/services/offscreen-audio-manager.ts`（前 80 行）、`src/popup/Popup.tsx`（前 80 行）、`src/popup/use-countdown.ts`、`src/options/HistoryExportImport.tsx`（前 60 行）、`scripts/package.sh`、`public/audio/`（37 个 MP3）。

**samueljun/tomato-clock**（https://github.com/samueljun/tomato-clock，只看结构和权限，未复制代码）：`src/manifest.json`、`package.json`、`LICENSE.txt`（前 15 行）、`webpack.config.js`（前 100 行）、`src/background/timer.ts`、`src/background/sound.ts`（前 60 行）、`src/utils/settings.ts`、`src/assets/`（6 个 MP3）。
