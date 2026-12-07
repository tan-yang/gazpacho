/** 繁體中文 */

import type { Messages } from '../i18n.js';

export const zhTW: Messages = {
  phaseFocus: '專注',
  phaseShortBreak: '短休息',
  phaseLongBreak: '長休息',
  paused: '已暫停',
  start: '開始',
  pause: '暫停',
  resume: '繼續',
  resetAction: '重設',
  skipAction: '跳過目前階段',
  settingsHistory: '設定與歷史',
  tomatoesToday: '今天完成 {n} 個番茄',
  todayCount: '今天 {n} 個',
  toLongBreak: '距長休息 {n} 個',
  longBreakNow: '長休息',
  cycleProgress: '本輪已完成 {done}/{total} 個專注',

  optionsTitle: 'Gazpacho — 設定與歷史',
  brandTagline: '一碗冷番茄湯。同樣的番茄，換個涼快的吃法。',
  intervals: '時間間隔',
  soundAlerts: '聲音與提醒',
  history: '歷史',
  about: '關於',
  language: '語言',

  focusLength: '專注時長',
  shortBreak: '短休息',
  longBreak: '長休息',
  longBreakEvery: '長休息間隔',
  minutesUnit: '分鐘',
  sessionsUnit: '個番茄',
  intervalsHint: '專注、短休息、長休息皆可設為 1–1440 分鐘。長休息間隔為 1–24 個番茄。',

  tickSound: '專注時播放滴答聲',
  tickVolume: '滴答音量',
  chime: '提示音',
  preview: '試聽',
  chimeOnEnd: '階段結束時播放提示音',
  notificationOnEnd: '階段結束時傳送桌面通知',
  autoStartNext: '自動開始下一階段',

  statToday: '今日',
  statWeek: '近 7 天',
  statMonth: '本月',
  statFocusMonth: '本月專注',
  last14Days: '近 14 天',
  sessionsPerDay: '每日完成的專注次數',
  exportCsv: '匯出 CSV',
  exportJson: '匯出 JSON',
  importBackup: '匯入備份',
  historyNote:
    '歷史只保存在本機。清除瀏覽器資料或更換電腦前請先匯出備份。任何資料都不會上傳。',
  dangerZone: '危險操作',
  deleteWarning: '刪除歷史無法復原，請先匯出備份。',
  deleteAll: '刪除全部歷史',

  saved: '已儲存',
  exportedCsv: '已匯出 {n} 筆記錄為 CSV',
  exportedJson: '已匯出 {n} 筆記錄為 JSON',
  importedNew: '已匯入 {n} 筆新記錄{skipped}。',
  importedNone: '這 {n} 筆記錄已經在你的歷史裡，無需重複匯入。',
  unreadableFile: '該檔案裡沒有可讀取的記錄，未做任何變更。',
  tooLargeFile: '該檔案有 {mb} MB，遠大於備份檔應有的體積，未做任何變更。',
  historyDeleted: '歷史已刪除。',
  confirmDelete: '確定刪除本機上的全部 Gazpacho 歷史？此操作無法復原。如需保留請先匯出備份。',

  aboutBody: 'Gazpacho 免費且開源（MIT）。沒有帳號、沒有廣告、沒有追蹤，歷史功能永遠不會被拿來收費。',
  aboutPermissions:
    '權限說明：alarms（瀏覽器暫停擴充功能時也能準時響鈴）、storage（在本機儲存設定與歷史）、notifications（告知某個階段已結束）、offscreen（Manifest V3 下播放聲音）。不讀取你的分頁，也不讀取瀏覽記錄。',
  trademark:
    'Pomodoro® 是 Francesco Cirillo 的註冊商標。Gazpacho 與 Francesco Cirillo 無關聯，也未獲其認可或贊助。',
  versionLine: '版本 {v} · MIT 授權 · github.com/tan-yang/gazpacho',

  notifyFocusDone: '專注完成',
  notifyBreakOver: '休息結束',
  notifyBreakNext: '該短休息了。',
  notifyBreakLong: '該長休息了。',
  notifyReadyNext: '可以開始下一輪專注了。',
};
