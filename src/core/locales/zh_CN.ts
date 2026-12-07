/** 简体中文 */

import type { Messages } from '../i18n.js';

export const zhCN: Messages = {
  phaseFocus: '专注',
  phaseShortBreak: '短休息',
  phaseLongBreak: '长休息',
  paused: '已暂停',
  start: '开始',
  pause: '暂停',
  resume: '继续',
  resetAction: '重置',
  skipAction: '跳过当前阶段',
  settingsHistory: '设置与历史',
  tomatoesToday: '今天完成 {n} 个番茄',
  todayCount: '今天 {n} 个',
  toLongBreak: '距长休息 {n} 个',
  longBreakNow: '长休息',
  cycleProgress: '本轮已完成 {done}/{total} 个专注',

  optionsTitle: 'Gazpacho — 设置与历史',
  brandTagline: '一碗冷番茄汤。同样的番茄，换个凉快的吃法。',
  intervals: '时间间隔',
  soundAlerts: '声音与提醒',
  history: '历史',
  about: '关于',
  language: '语言',

  focusLength: '专注时长',
  shortBreak: '短休息',
  longBreak: '长休息',
  longBreakEvery: '长休息间隔',
  minutesUnit: '分钟',
  sessionsUnit: '个番茄',
  intervalsHint: '专注、短休息、长休息均可设为 1–1440 分钟。长休息间隔为 1–24 个番茄。',

  tickSound: '专注时播放滴答声',
  tickVolume: '滴答音量',
  chime: '提示音',
  preview: '试听',
  chimeOnEnd: '阶段结束时播放提示音',
  notificationOnEnd: '阶段结束时发送桌面通知',
  autoStartNext: '自动开始下一阶段',

  statToday: '今日',
  statWeek: '近 7 天',
  statMonth: '本月',
  statFocusMonth: '本月专注',
  last14Days: '近 14 天',
  sessionsPerDay: '每日完成的专注次数',
  exportCsv: '导出 CSV',
  exportJson: '导出 JSON',
  importBackup: '导入备份',
  historyNote:
    '历史只保存在本机。清理浏览器数据或更换电脑前请先导出备份。任何数据都不会上传。',
  dangerZone: '危险操作',
  deleteWarning: '删除历史无法撤销，请先导出备份。',
  deleteAll: '删除全部历史',

  saved: '已保存',
  exportedCsv: '已导出 {n} 条记录为 CSV',
  exportedJson: '已导出 {n} 条记录为 JSON',
  importedNew: '已导入 {n} 条新记录{skipped}。',
  importedNone: '这 {n} 条记录已经在你的历史里，无需重复导入。',
  unreadableFile: '该文件里没有可读取的记录，未做任何更改。',
  tooLargeFile: '该文件有 {mb} MB，远大于备份文件应有的体积，未做任何更改。',
  historyDeleted: '历史已删除。',
  confirmDelete: '确定删除本机上的全部 Gazpacho 历史？此操作无法撤销。如需保留请先导出备份。',

  aboutBody: 'Gazpacho 免费且开源（MIT）。没有账号、没有广告、没有埋点，历史功能永远不会被拿来收费。',
  aboutPermissions:
    '权限说明：alarms（浏览器挂起扩展时也能准时响铃）、storage（在本机保存设置与历史）、notifications（告知某个阶段已结束）、offscreen（Manifest V3 下播放声音）。不读取你的标签页，也不读取浏览历史。',
  trademark:
    'Pomodoro® 是 Francesco Cirillo 的注册商标。Gazpacho 与 Francesco Cirillo 无关联，也未获其认可或赞助。',
  versionLine: '版本 {v} · MIT 许可证 · github.com/tan-yang/gazpacho',

  notifyFocusDone: '专注完成',
  notifyBreakOver: '休息结束',
  notifyBreakNext: '该短休息了。',
  notifyBreakLong: '该长休息了。',
  notifyReadyNext: '可以开始下一轮专注了。',
};
