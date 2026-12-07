/** 日本語 */

import type { Messages } from '../i18n.js';

export const ja: Messages = {
  phaseFocus: '集中',
  phaseShortBreak: '短い休憩',
  phaseLongBreak: '長い休憩',
  paused: '一時停止中',
  start: '開始',
  pause: '一時停止',
  resume: '再開',
  resetAction: 'リセット',
  skipAction: 'フェーズをスキップ',
  settingsHistory: '設定と履歴',
  tomatoesToday: '今日のポモドーロ {n} 個',
  todayCount: '今日 {n} 個',
  toLongBreak: '長い休憩まで {n} 個',
  longBreakNow: '長い休憩',
  cycleProgress: 'このサイクルで {done}/{total} セット完了',

  optionsTitle: 'Gazpacho — 設定と履歴',
  brandTagline: '冷たいトマトスープ。同じトマトを、冷たくどうぞ。',
  intervals: 'インターバル',
  soundAlerts: 'サウンドと通知',
  history: '履歴',
  about: 'このアプリについて',
  language: '言語',

  focusLength: '集中時間',
  shortBreak: '短い休憩',
  longBreak: '長い休憩',
  longBreakEvery: '長い休憩の間隔',
  minutesUnit: '分',
  sessionsUnit: 'セット',
  intervalsHint:
    '集中・短い休憩・長い休憩はそれぞれ 1〜1440 分で設定できます。長い休憩の間隔は 1〜24 セットです。',

  tickSound: '集中中に秒針音を鳴らす',
  tickVolume: '秒針音の音量',
  chime: 'チャイム',
  preview: '試聴',
  chimeOnEnd: 'フェーズ終了時にチャイムを鳴らす',
  notificationOnEnd: 'フェーズ終了時にデスクトップ通知を出す',
  autoStartNext: '次のフェーズを自動で開始',

  statToday: '今日',
  statWeek: '過去 7 日間',
  statMonth: '今月',
  statFocusMonth: '今月の集中時間',
  last14Days: '過去 14 日間',
  sessionsPerDay: '1 日あたりの完了した集中回数',
  exportCsv: 'CSV を書き出す',
  exportJson: 'JSON を書き出す',
  importBackup: 'バックアップを読み込む',
  historyNote:
    '履歴はこの端末にのみ保存されます。サイトデータを消去したり別の PC に移す前に、必ずバックアップを書き出してください。データがアップロードされることはありません。',
  dangerZone: '危険な操作',
  deleteWarning: '履歴の削除は元に戻せません。先にバックアップを書き出してください。',
  deleteAll: '履歴をすべて削除',

  saved: '保存しました',
  exportedCsv: '{n} 件を CSV として書き出しました',
  exportedJson: '{n} 件を JSON として書き出しました',
  importedNew: '新しい {n} 件を読み込みました{skipped}。',
  importedNone: 'この {n} 件はすでに履歴にあります。追加するものはありません。',
  unreadableFile: 'このファイルには読み込める記録がありませんでした。何も変更していません。',
  tooLargeFile: 'このファイルは {mb} MB あり、バックアップとしては大きすぎます。何も変更していません。',
  historyDeleted: '履歴を削除しました。',
  confirmDelete:
    'この端末上の Gazpacho の履歴をすべて削除しますか？元に戻せません。必要なら先にバックアップを書き出してください。',

  aboutBody:
    'Gazpacho は無料のオープンソース（MIT）です。アカウント不要、広告なし、トラッキングなし。履歴機能を有料化することは決してありません。',
  aboutPermissions:
    '権限について：alarms（Chrome が拡張機能を停止しても時間どおりに鳴らすため）、storage（設定と履歴を端末内に保存）、notifications（フェーズ終了の通知）、offscreen（Manifest V3 で音を再生）。タブや閲覧履歴にはアクセスしません。',
  trademark:
    'Pomodoro® は Francesco Cirillo の登録商標です。Gazpacho は Francesco Cirillo と提携・承認・スポンサーの関係にありません。',
  versionLine: 'バージョン {v} · MIT ライセンス · github.com/tan-yang/gazpacho',

  authorZoneTitle: '作者から、おすすめ、レシピ',
  devNoteTitle: '作者より',
  devNoteIntro:
    'Gazpacho は余暇に作っています。だから進みは遅く、機能も少なめです。少ないのは、わざとです。',
  devNotePrivacy:
    'アカウントなし、広告なし、トラッキングなし。何回使ったか、どの日に集中したかは、こちらでは分かりません。履歴はあなたのブラウザにだけ残り、書き出せば持ち運べます。',
  devNoteFeatures:
    'やらないと決めている機能もあります。連続記録、バッジ、ランキングです。こういうものは、やることを終わらせるより数字を気にさせる傾向があります。',
  devNotePermissions:
    '必要な権限は上に書いてあります。タブや閲覧履歴にはアクセスしません。',
  devNoteSupport: '少しでも集中を守れたなら、コーヒーをごちそうしてもらえると嬉しいです',
  recommendTitle: 'ついでに紹介',
  tradingClockDesc: '相場を見るときの時計。各取引所が今開いているかが分かります。',
  perritoDesc:
    '犬が画面時間を見守ってくれるアプリ。小さな犬が一緒にいて、休憩のタイミングをやさしく知らせてくれます。',

  recipeTitle: 'Gazpacho のレシピ',
  recipeIntro:
    'Gazpacho はスペイン・アンダルシアの冷たいスープで、夏によく食べられます。作り方は簡単。熟したトマトが一番大事です。',
  recipeIngredients: '材料',
  recipeServes: '4 人分',
  ingredientTomatoes: '熟したトマト',
  ingredientCucumber: 'きゅうり',
  ingredientPepper: '赤パプリカ',
  ingredientGarlic: 'にんにく',
  ingredientBread: '前日のパン（耳を除く）',
  ingredientOil: 'エクストラバージンオリーブオイル',
  ingredientVinegar: 'シェリーヴィネガー',
  ingredientSalt: '塩',
  amountToTaste: '適量',
  amountVinegar: '大さじ 2',
  ingredientWater: '氷水（固さの調整用）',
  recipeToppings:
    'お好みで盛り付けに：角切りのトマト・きゅうり・赤パプリカ、パンのクルトン、ゆで卵のみじん切り、オリーブオイル少々。',
  recipeSteps: '作り方',
  stepTomatoes:
    'トマトの上に十字の切り込みを入れ、熱湯で 30 秒ゆでて冷水にとる。皮と種を取り除き、ざく切りにする。',
  stepVegetables:
    'きゅうりは皮をむいてざく切りにする。赤パプリカは種とわたを取り除いてざく切りにする。にんにくは皮をむく。',
  stepBread: 'パンを小さくちぎり、水に浸してやわらかくし、水気を絞る。',
  stepBlend:
    'トマト、きゅうり、赤パプリカ、にんにく、パンをミキサーに入れ、塩とシェリーヴィネガーを加えて、まず低速で回す。',
  stepOil: 'オリーブオイルを少しずつ加えながら、なめらかで色が均一になるまで回し続ける。',
  stepAdjust: '氷水を加えて好みの固さに調整する。より細かい口当たりにしたいなら、細かい網でこす。',
  stepSeason: '味を見て、塩と酢を調整する。',
  stepChill: '2 時間以上冷蔵する。しっかり冷えてから食べる。',
  stepServe: '薬味は小皿に分けておき、食卓で各自が好きに加える。',

  notifyFocusDone: '集中が完了しました',
  notifyBreakOver: '休憩終了',
  notifyBreakNext: '短い休憩の時間です。',
  notifyBreakLong: '長い休憩の時間です。',
  notifyReadyNext: '次の集中を始めましょう。',
};
