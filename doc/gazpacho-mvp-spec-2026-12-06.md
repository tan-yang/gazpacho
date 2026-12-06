# Gazpacho — Pomodoro Timer · MVP 规格书

2026-12-06 定版。目标：接住 Marinara 的用户，做他们点名要的那款计时器。

## 一句话定位

免费、无账号、权限最小、可靠的番茄钟。Marinara 是番茄酱，Gazpacho 是西班牙冷番茄汤，同样的番茄，换个凉快的吃法。

## 背景（为什么做这个）

- 原版 Marinara 约 9 万用户、4.8 分，下架后继任者 Marinara New 只剩 2 万用户、3.2 分。
- Marinara New 差评集中在三件事：历史统计改成付费（18 条差评主题）、计时器暂停恢复失灵、闹钟不响、数据被删；还被指偷开源代码、多余权限、刷好评。
- 用户在差评区贴开源 fork 的链接求替代品，但那个 fork 只有 88 个用户，没人找得到它。Passata、Hourcraft、Focus25 已经在抢同一批人，窗口在收窄。

## v1.0 功能清单（只做这些）

1. **25/5/15 循环，可全自定义**：工作、短休息、长休息时长、长休息前做几个番茄，全部免费可调。这是用户点名表扬最多的功能（24/99 条评价），Hourcraft 把它收进 Pro 付费，正好反着做。
2. **工具栏倒计时**：徽章上直接显示剩余分钟数，不打开弹窗也看得见。17/99 条评价点名表扬。
3. **时间戳计时，绝不漂移**：存结束时间戳，不用 tick 循环。浏览器挂起、电脑睡眠、改系统时间都不丢时间。这是番茄钟插件最常见的投诉，先过这一关。
4. **暂停、恢复必须可靠**：暂停 5 分钟回来继续从暂停处计时，不跳 0 分钟，不算成已完成。这是 Marinara New 被点名骂的 bug，写进测试清单。
5. **历史和统计，免费、本地、丢不了**：每天完成几个番茄、专注了多久，周视图；全部存在本地；支持导出 CSV/JSON 备份。数据被删是用户心里的刺，导出就是解药。
6. **tick 声 + 提示音**：tick 开关，几种提示音。用 WebAudio 生成，不放音频文件，不占体积。
7. **桌面通知**：阶段结束时通知，可选。
8. **键盘快捷键**：开始/暂停、重置、跳过。原版就有。
9. **自动开始下一阶段**：可选开关，默认关。
10. **设置同步，零后端**：只用 chrome.storage.sync 同步设置（时长、声音开关），走用户自己的 Google 账号，不建服务器、不收钱。这是免费的同步，不碰历史数据。
11. **弹窗极简**：大倒计时、开始/暂停/重置、循环圆点、今日完成数。没有第二屏。

## 明确不做的事（克制就是卖点）

- 不加待办、不加任务管理
- 不加网站屏蔽
- 不加音乐、白噪音库
- 不加连胜、游戏化、成就
- 不加账号、不加后端、不加云同步历史
- 不加广告、不设付费档、不设 Premium
- 不加任何统计上报和分析

## 权限清单（只申请这些，每个都有说法）

| 权限 | 用途 | 说明 |
| --- | --- | --- |
| alarms | 阶段结束准时响铃 | 浏览器挂起插件后闹钟还能响 |
| storage | 设置和历史存在本地 | 不上传，数据只在用户设备上 |
| notifications | 阶段结束的桌面提醒 | 可选 |
| offscreen | MV3 下播放提示音 | 只用来发声，不读任何页面 |

明确不要：tabs、history、webNavigation、host permissions、contextMenus。Marinara New 要了 6 个权限（含 tabs、offscreen、contextMenus）被用户翻出来骂；6 万用户的 Pomodoro Chrome Extension 只用了 storage + alarms。

## 技术要点

- Manifest V3（V2 已退役，只能用 V3）。
- 计时用时间戳：存 endTime，剩余时间 = endTime − now；暂停时存剩余毫秒，恢复时重算 endTime。
- 提示音用 WebAudio 生成，不放音频文件。
- 体积预算：整个安装包 < 1MB。Marinara New 从 1.9MB 膨胀到 65.8MB，体积本身已成信任信号。
- 许可证 MIT（自己从零重写，许可证自己定；参考了 enhanced 等开源项目，README 写清致谢），代码放 GitHub，商店页挂链接。

## 从零重写避坑清单（对照报告的教训，2026-12-06 补）

对照报告挖出来的坑就是重写时要躲的坑：

1. 计时：存 endTime 时间戳；阶段到期用 chrome.alarms（阶段结束闹钟 + 徽章刷新闹钟，锚定徽章数字真正变化的那一刻）；唤醒后拿墙钟对账，到期补结算；最后 90 秒加 setTimeout 精确收尾，闹钟是兜底。不要用 1 秒 setInterval 做到期触发，worker 睡了就停。
2. 暂停/恢复：状态不对直接返回，不要抛错；先持久化再通知；暂停时清闹钟；恢复重算 endTime 并重设闹钟。
3. 完成计数：计数 +1 和停表合成一次写操作，用 phaseEndTime 做幂等键；不要按分钟去重（同一分钟两个真会话会被丢）。
4. 月统计：按 YYYY-MM-DD 日键比较，不要只比 getMonth()（会把 2024 年 3 月算进 2026 年 3 月）。
5. 读到损坏的历史数据不要静默返回空（等于清空用户数据），要容错。
6. 徽章：向下取整 + <1m；读时钟不读快照；开场先画设定时长；颜色对比度要够。
7. 任何入口先等存储读完（ready 门），不要拿默认状态把运行中的计时器清掉。
8. 设置校验：时长 clamp 到 1–1440 分钟，长休息间隔 ≤24。
9. 声音用 WebAudio 振荡器生成，不要放 MP3（体积 + CC BY-NC 授权）。
10. 权限只留 alarms、storage、notifications、offscreen 四个；不要 tabs、contextMenus。
11. 体积 < 1MB：不用 React/echarts/recharts，普通 JS/TS 就够。

## 商店上架文案

**标题**：Gazpacho — Pomodoro Timer（标题权重最高，必须带 Pomodoro Timer 才能被搜到）

**短描述**（115 字符，限 132 字符内）：
> Free Pomodoro timer, a Marinara alternative. No account, no ads. Toolbar countdown, custom intervals, free history.

**长描述**：
> Marinara is a tomato sauce. Gazpacho is a cold tomato soup. Same tomato, served cold.
>
> Gazpacho is a free Pomodoro timer for Chrome. No account. No ads. No tracking. No paywall — history and statistics are free, forever.
>
> - 25/5/15 Pomodoro cycles, fully customizable: set any work, short break, and long break length
> - Countdown right in the toolbar badge, so you always know where you are
> - Pause and resume that actually work
> - Tick sound and gentle chimes
> - History and statistics, stored locally on your device, exportable anytime
> - Keyboard shortcuts: start/pause, reset, skip
> - Settings sync across your Chrome browsers with your Google account — free, no server of ours involved
>
> Permissions, and why each one exists: alarms (to ring on time even when Chrome suspends the extension), storage (your settings and history, on your device), notifications (to tell you a session ended), offscreen (to play sounds in Manifest V3). That's it. No access to your tabs, no browsing history, no data leaves your device.
>
> What we will never do: charge for history or statistics, require an account, show ads, or sell your data.
>
> Open source (MIT): [GitHub 链接]

**截图**（4 张）：弹窗倒计时 + 循环圆点；工具栏徽章特写；历史统计页；设置页（自定义时长）。

**图标**：一碗红色冷汤或一个番茄，别跟 Marinara 的番茄图标撞脸。

**分类**：Productivity（没有则选 Workflow & Planning）。

**关键词**：pomodoro timer, marinara alternative, focus timer, tomato timer, study timer。

## 发布清单（按顺序）

1. GitHub 建新库，从零写，MIT 开源，README 写清番茄汤的故事、参考来源致谢和“永不做的事”。
2. 写完 v1.0，跑完下面的测试清单再上架。
3. 商店上架：标题、短描述、长描述、4 张截图、图标。
4. 自荐 Featured 徽章（可自荐，不可购买）。
5. AlternativeTo 上架 Marinara 的替代品。
6. Reddit 发一帖：r/productivity、r/pomodoro，诚实说明“做了个免费的 Marinara 替代品”，并回答已有的求替代品帖子。不刷屏。
7. Product Hunt 同日提交，但不指望它：11 月里七八个番茄钟全是 0–3 个赞，没一个被推荐，这个品类的用户不在 PH。
8. Trading Clock 弹窗页脚加一行交叉推广（74 个用户，聊胜于无）。

## 成功指标

- 1,000 用户是第一条线：全店只有 8.4% 的插件达到，2026 年新品只有 1.8% 达到。
- 评分 ≥ 4.5，守住 4.0 的门槛。
- 周活用户增长、评价新鲜度。

## 上架前测试清单（两处命脉先测）

- [ ] 暂停 5 分钟 → 恢复 → 从暂停处继续，不跳 0 分钟，不算已完成（Jakub 的 bug）
- [ ] 专注中合上笔记本睡 30 分钟 → 醒来剩余时间正确
- [ ] 关掉弹窗 / 浏览器挂起 → 闹钟准时响
- [ ] 重启浏览器 → 历史记录完好
- [ ] 改系统时间 → 计时不受影响
- [ ] 安装包 < 1MB
- [ ] 权限只有 alarms、storage、notifications、offscreen 四项
- [ ] 导出 CSV/JSON 能正常备份和恢复
