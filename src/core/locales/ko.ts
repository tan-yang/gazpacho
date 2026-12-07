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

  notifyFocusDone: '집중 완료',
  notifyBreakOver: '휴식 종료',
  notifyBreakNext: '짧은 휴식할 시간입니다.',
  notifyBreakLong: '긴 휴식할 시간입니다.',
  notifyReadyNext: '다음 집중을 시작할 준비가 되었습니다.',
};
