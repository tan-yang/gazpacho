/** Русский */

import type { Messages } from '../i18n.js';

export const ru: Messages = {
  phaseFocus: 'Фокус',
  phaseShortBreak: 'Короткий перерыв',
  phaseLongBreak: 'Длинный перерыв',
  paused: 'Пауза',
  start: 'Начать',
  pause: 'Пауза',
  resume: 'Продолжить',
  resetAction: 'Сбросить',
  skipAction: 'Пропустить этап',
  settingsHistory: 'Настройки и история',
  tomatoesToday: 'Помидоров сегодня: {n}',
  todayCount: 'Сегодня: {n}',
  toLongBreak: 'До длинного перерыва: {n}',
  longBreakNow: 'Длинный перерыв',
  cycleProgress: 'Выполнено {done} из {total} сеансов в этом цикле',

  optionsTitle: 'Gazpacho — Настройки и история',
  brandTagline: 'Холодный томатный суп. Тот же помидор, только охлаждённый.',
  intervals: 'Интервалы',
  soundAlerts: 'Звук и уведомления',
  history: 'История',
  about: 'О программе',
  language: 'Язык',

  focusLength: 'Длительность фокуса',
  shortBreak: 'Короткий перерыв',
  longBreak: 'Длинный перерыв',
  longBreakEvery: 'Длинный перерыв каждые',
  minutesUnit: 'мин',
  sessionsUnit: 'сеансов',
  intervalsHint:
    'Фокус, короткий и длинный перерыв можно задать от 1 до 1440 минут. Длинный перерыв наступает каждые 1–24 сеанса.',

  tickSound: 'Тиканье во время фокуса',
  tickVolume: 'Громкость тиканья',
  chime: 'Звонок',
  preview: 'Прослушать',
  chimeOnEnd: 'Звонок по окончании этапа',
  notificationOnEnd: 'Уведомление на рабочем столе по окончании этапа',
  autoStartNext: 'Автоматически начинать следующий этап',

  statToday: 'сегодня',
  statWeek: 'последние 7 дней',
  statMonth: 'в этом месяце',
  statFocusMonth: 'фокус за месяц',
  last14Days: 'Последние 14 дней',
  sessionsPerDay: 'Завершённых сеансов фокуса по дням',
  exportCsv: 'Экспорт в CSV',
  exportJson: 'Экспорт в JSON',
  importBackup: 'Импорт резервной копии',
  historyNote:
    'История хранится только на этом устройстве. Экспортируйте копию, прежде чем очищать данные сайта или переходить на другой компьютер. Ничего никуда не отправляется.',
  dangerZone: 'Опасная зона',
  deleteWarning: 'Удаление истории необратимо. Сначала экспортируйте копию.',
  deleteAll: 'Удалить всю историю',

  saved: 'Сохранено',
  exportedCsv: 'Экспортировано сеансов в CSV: {n}',
  exportedJson: 'Экспортировано сеансов в JSON: {n}',
  importedNew: 'Импортировано новых сеансов: {n}{skipped}.',
  importedNone: 'Эти сеансы ({n}) уже есть в истории. Добавлять нечего.',
  unreadableFile: 'В этом файле не нашлось читаемых сеансов. Ничего не изменено.',
  tooLargeFile:
    'Размер файла {mb} МБ — слишком много для резервной копии Gazpacho. Ничего не изменено.',
  historyDeleted: 'История удалена.',
  confirmDelete:
    'Удалить всю историю Gazpacho на этом устройстве? Это необратимо. Если история может понадобиться, сначала экспортируйте копию.',

  aboutBody:
    'Gazpacho бесплатен и имеет открытый исходный код (MIT). Без аккаунта, рекламы и слежки; история никогда не будет платной.',
  aboutPermissions:
    'Разрешения: alarms (звонить вовремя, даже если Chrome приостановил расширение), storage (ваши настройки и история на вашем устройстве), notifications (сообщать об окончании сеанса), offscreen (воспроизводить звук в Manifest V3). Нет доступа к вкладкам и истории браузера.',
  trademark:
    'Pomodoro® — зарегистрированный товарный знак Francesco Cirillo. Gazpacho не связано с Francesco Cirillo, не одобрено и не спонсируется им.',
  versionLine: 'Версия {v} · Лицензия MIT · github.com/tan-yang/gazpacho',

  notifyFocusDone: 'Сеанс фокуса завершён',
  notifyBreakOver: 'Перерыв окончен',
  notifyBreakNext: 'Пора на короткий перерыв.',
  notifyBreakLong: 'Пора на длинный перерыв.',
  notifyReadyNext: 'Можно начинать следующий сеанс фокуса.',
};
