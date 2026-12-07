/** 한국어 */

import type { Messages } from '../i18n.js';

export const ko: Messages = {
  phaseFocus: '집중',
  phaseShortBreak: '짧은 휴식',
  phaseLongBreak: '긴 휴식',
  paused: '일시정지됨',
  start: '시작',
  pause: '일시정지',
  resume: '계속',
  resetAction: '초기화',
  skipAction: '단계 건너뛰기',
  settingsHistory: '설정 및 기록',
  tomatoesToday: '오늘 토마토 {n}개',
  todayCount: '오늘 {n}개',
  toLongBreak: '긴 휴식까지 {n}개',
  longBreakNow: '긴 휴식',
  cycleProgress: '이번 주기에서 {done}/{total}회 완료',

  optionsTitle: 'Gazpacho — 설정 및 기록',
  brandTagline: '차가운 토마토 수프. 같은 토마토, 차갑게.',
  intervals: '간격',
  soundAlerts: '소리 및 알림',
  history: '기록',
  about: '정보',
  language: '언어',

  focusLength: '집중 시간',
  shortBreak: '짧은 휴식',
  longBreak: '긴 휴식',
  longBreakEvery: '긴 휴식 간격',
  minutesUnit: '분',
  sessionsUnit: '회',
  intervalsHint:
    '집중, 짧은 휴식, 긴 휴식은 각각 1–1440분으로 설정할 수 있습니다. 긴 휴식 간격은 1–24회입니다.',

  tickSound: '집중 중 째깍 소리 재생',
  tickVolume: '째깍 소리 볼륨',
  chime: '알림음',
  preview: '미리 듣기',
  chimeOnEnd: '단계가 끝나면 알림음 재생',
  notificationOnEnd: '단계가 끝나면 데스크톱 알림 표시',
  autoStartNext: '다음 단계 자동 시작',

  statToday: '오늘',
  statWeek: '최근 7일',
  statMonth: '이번 달',
  statFocusMonth: '이번 달 집중 시간',
  last14Days: '최근 14일',
  sessionsPerDay: '일별 완료한 집중 횟수',
  exportCsv: 'CSV 내보내기',
  exportJson: 'JSON 내보내기',
  importBackup: '백업 가져오기',
  historyNote:
    '기록은 이 기기에만 저장됩니다. 사이트 데이터를 지우거나 다른 컴퓨터로 옮기기 전에 반드시 백업을 내보내세요. 어떤 데이터도 업로드되지 않습니다.',
  dangerZone: '위험 구역',
  deleteWarning: '기록 삭제는 되돌릴 수 없습니다. 먼저 백업을 내보내세요.',
  deleteAll: '모든 기록 삭제',

  saved: '저장됨',
  exportedCsv: '{n}개 기록을 CSV로 내보냈습니다',
  exportedJson: '{n}개 기록을 JSON으로 내보냈습니다',
  importedNew: '새 기록 {n}개를 가져왔습니다{skipped}.',
  importedNone: '이 {n}개 기록은 이미 있습니다. 추가할 항목이 없습니다.',
  unreadableFile: '이 파일에는 읽을 수 있는 기록이 없습니다. 아무것도 변경하지 않았습니다.',
  tooLargeFile: '이 파일은 {mb} MB로 백업 파일로는 너무 큽니다. 아무것도 변경하지 않았습니다.',
  historyDeleted: '기록을 삭제했습니다.',
  confirmDelete:
    '이 기기의 Gazpacho 기록을 모두 삭제할까요? 되돌릴 수 없습니다. 필요하면 먼저 백업을 내보내세요.',

  aboutBody:
    'Gazpacho는 무료 오픈소스(MIT)입니다. 계정도, 광고도, 추적도 없으며 기록 기능을 유료화하지 않습니다.',
  aboutPermissions:
    '권한 안내: alarms(Chrome이 확장 프로그램을 중단해도 제때 울리도록), storage(설정과 기록을 기기에 저장), notifications(단계 종료 알림), offscreen(Manifest V3에서 소리 재생). 탭이나 방문 기록에는 접근하지 않습니다.',
  trademark:
    'Pomodoro®는 Francesco Cirillo의 등록 상표입니다. Gazpacho는 Francesco Cirillo와 제휴, 보증, 후원 관계가 없습니다.',
  versionLine: '버전 {v} · MIT 라이선스 · github.com/tan-yang/gazpacho',

  authorZoneTitle: '만든 사람의 말, 추천, 레시피',
  devNoteTitle: '만든 사람의 말',
  devNoteIntro:
    'Gazpacho는 여가 시간에 만듭니다. 그래서 진행이 느리고 기능도 적습니다. 적은 것은 의도한 겁니다.',
  devNotePrivacy:
    '계정도, 광고도, 추적도 없습니다. 얼마나 썼는지, 언제 집중했는지는 저도 모릅니다. 기록은 사용자의 브라우저에만 남고, 내보내면 다른 곳으로 옮길 수 있습니다.',
  devNoteFeatures:
    '일부러 만들지 않는 기능도 있습니다. 연속 기록, 배지, 순위표입니다. 이런 것들은 일을 끝내기보다 숫자를 신경 쓰게 만드는 경향이 있습니다.',
  devNotePermissions:
    '필요한 권한은 위에 적어 두었습니다. 탭이나 방문 기록은 읽지 않습니다.',
  devNoteSupport: '집중을 조금이라도 지켰다면, 커피 한 잔 사 주시면 기쁘겠습니다',
  recommendTitle: '덤으로 소개',
  tradingClockDesc: '시장을 볼 때 쓰는 시계. 각 거래소가 지금 열려 있는지 보여 줍니다.',
  perritoDesc:
    '강아지가 화면 시간을 봐 주는 앱. 작은 강아지가 함께 있으면서 쉴 때를 부드럽게 알려 줍니다.',

  recipeTitle: 'Gazpacho 레시피',
  recipeIntro:
    'Gazpacho는 스페인 안달루시아의 찬 수프로, 여름에 가장 즐겨 먹습니다. 만드는 법은 간단합니다. 잘 익은 토마토가 가장 중요합니다.',
  recipeIngredients: '재료',
  recipeServes: '4인분',
  ingredientTomatoes: '잘 익은 토마토',
  ingredientCucumber: '오이',
  ingredientPepper: '빨간 파프리카',
  ingredientGarlic: '마늘',
  ingredientBread: '하루 지난 빵, 가장자리 제거',
  ingredientOil: '엑스트라 버진 올리브오일',
  ingredientVinegar: '셰리 식초',
  ingredientSalt: '소금',
  amountToTaste: '적당량',
  amountVinegar: '2큰술',
  ingredientWater: '얼음물, 농도 조절용',
  recipeToppings:
    '원하면 곁들임으로: 토마토, 오이, 빨간 파프리카를 깍둑썰기하고, 빵 크루통, 삶은 달걀 다진 것, 올리브오일을 조금 더합니다.',
  recipeSteps: '만드는 법',
  stepTomatoes:
    '토마토 위에 십자로 칼집을 내고 끓는 물에 30초 데친 뒤 찬물에 식힌다. 껍질과 씨를 제거하고 큼직하게 썬다.',
  stepVegetables:
    '오이는 껍질을 벗겨 큼직하게 썬다. 빨간 파프리카는 씨와 속을 제거하고 썬다. 마늘은 껍질을 벗긴다.',
  stepBread: '빵을 작게 찢어 물에 불린 뒤 물기를 짠다.',
  stepBlend:
    '토마토, 오이, 파프리카, 마늘, 빵을 믹서에 넣고 소금과 셰리 식초를 더해 우선 낮은 속도로 간다.',
  stepOil: '올리브오일을 천천히 넣으면서 매끄럽고 색이 고르게 될 때까지 계속 간다.',
  stepAdjust: '얼음물을 넣어 원하는 농도로 맞춘다. 더 곱게 하고 싶으면 고운 체에 한 번 거른다.',
  stepSeason: '맛을 보고 소금과 식초를 조절한다.',
  stepChill: '최소 2시간 냉장고에 둔다. 충분히 차갑게 식은 뒤에 먹는다.',
  stepServe: '곁들임은 작은 그릇에 따로 담아 식탁에서 각자 덜어 넣는다.',

  notifyFocusDone: '집중 완료',
  notifyBreakOver: '휴식 종료',
  notifyBreakNext: '짧은 휴식할 시간입니다.',
  notifyBreakLong: '긴 휴식할 시간입니다.',
  notifyReadyNext: '다음 집중을 시작할 준비가 되었습니다.',
};
