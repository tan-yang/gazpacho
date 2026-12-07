/** Português (Brasil) */

import type { Messages } from '../i18n.js';

export const ptBR: Messages = {
  phaseFocus: 'Foco',
  phaseShortBreak: 'Pausa curta',
  phaseLongBreak: 'Pausa longa',
  paused: 'Pausado',
  start: 'Iniciar',
  pause: 'Pausar',
  resume: 'Continuar',
  resetAction: 'Reiniciar',
  skipAction: 'Pular fase',
  settingsHistory: 'Configurações e histórico',
  tomatoesToday: '{n} tomates hoje',
  todayCount: '{n} hoje',
  toLongBreak: 'Faltam {n} para a pausa longa',
  longBreakNow: 'Pausa longa',
  cycleProgress: '{done} de {total} sessões concluídas neste ciclo',

  optionsTitle: 'Gazpacho — Configurações e histórico',
  brandTagline: 'Uma sopa de tomate gelada. O mesmo tomate, servido gelado.',
  intervals: 'Intervalos',
  soundAlerts: 'Som e avisos',
  history: 'Histórico',
  about: 'Sobre',
  language: 'Idioma',

  focusLength: 'Duração do foco',
  shortBreak: 'Pausa curta',
  longBreak: 'Pausa longa',
  longBreakEvery: 'Pausa longa a cada',
  minutesUnit: 'min',
  sessionsUnit: 'sessões',
  intervalsHint:
    'Foco, pausa curta e pausa longa podem ter de 1 a 1440 minutos cada. A pausa longa pode vir a cada 1–24 sessões.',

  tickSound: 'Tique-taque durante o foco',
  tickVolume: 'Volume do tique-taque',
  chime: 'Sino',
  preview: 'Ouvir',
  chimeOnEnd: 'Sino ao terminar uma fase',
  notificationOnEnd: 'Notificação na área de trabalho ao terminar uma fase',
  autoStartNext: 'Iniciar a próxima fase automaticamente',

  statToday: 'hoje',
  statWeek: 'últimos 7 dias',
  statMonth: 'este mês',
  statFocusMonth: 'foco este mês',
  last14Days: 'Últimos 14 dias',
  sessionsPerDay: 'Sessões de foco concluídas por dia',
  exportCsv: 'Exportar CSV',
  exportJson: 'Exportar JSON',
  importBackup: 'Importar backup',
  historyNote:
    'O histórico fica só neste dispositivo. Exporte um backup antes de limpar os dados do site ou trocar de computador. Nada é enviado para lugar nenhum.',
  dangerZone: 'Zona de perigo',
  deleteWarning: 'Apagar o histórico não pode ser desfeito. Exporte um backup antes.',
  deleteAll: 'Apagar todo o histórico',

  saved: 'Salvo',
  exportedCsv: '{n} sessões exportadas como CSV',
  exportedJson: '{n} sessões exportadas como JSON',
  importedNew: '{n} novas sessões importadas{skipped}.',
  importedNone: 'Essas {n} sessões já estão no seu histórico. Nada a adicionar.',
  unreadableFile: 'Esse arquivo não continha nenhuma sessão legível. Nada foi alterado.',
  tooLargeFile:
    'Esse arquivo tem {mb} MB, grande demais para um backup do Gazpacho. Nada foi alterado.',
  historyDeleted: 'Histórico apagado.',
  confirmDelete:
    'Apagar todo o histórico do Gazpacho neste dispositivo? Não pode ser desfeito. Exporte um backup antes se achar que vai querer.',

  aboutBody:
    'O Gazpacho é gratuito e de código aberto (MIT). Sem conta, sem anúncios, sem rastreamento, e o histórico nunca será vendido.',
  aboutPermissions:
    'Permissões: alarms (tocar na hora certa mesmo quando o Chrome suspende a extensão), storage (suas configurações e histórico, no seu dispositivo), notifications (avisar quando uma sessão termina), offscreen (tocar som no Manifest V3). Sem acesso às suas abas nem ao histórico de navegação.',
  trademark:
    'Pomodoro® é marca registrada de Francesco Cirillo. O Gazpacho não é afiliado, endossado nem patrocinado por Francesco Cirillo.',
  versionLine: 'Versão {v} · Licença MIT · github.com/tan-yang/gazpacho',

  notifyFocusDone: 'Sessão de foco concluída',
  notifyBreakOver: 'Pausa encerrada',
  notifyBreakNext: 'Hora de uma pausa curta.',
  notifyBreakLong: 'Hora de uma pausa longa.',
  notifyReadyNext: 'Pronto para a próxima sessão de foco.',
};
