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

  authorZoneTitle: 'Do autor, links e uma receita',
  devNoteTitle: 'Uma nota do autor',
  devNoteIntro:
    'Faço o Gazpacho no meu tempo livre, então ele avança devagar e faz pouco. Fazer pouco é de propósito.',
  devNotePrivacy:
    'Sem conta, sem anúncios, sem rastreamento. Não sei quantas vezes você usa nem em que dias se concentrou. O histórico fica no seu navegador, e você pode exportá-lo e levar com você.',
  devNoteFeatures:
    'Tem coisas que não pretendo fazer: sequências, medalhas, rankings. Costumam fazer as pessoas olharem para os números em vez de terminar o trabalho.',
  devNotePermissions:
    'As permissões que ele pede estão explicadas acima. Ele não lê suas abas nem seu histórico de navegação.',
  devNoteSupport: 'Se ele te ajudou a se distrair um pouco menos, fique à vontade para me pagar um café',
  recommendTitle: 'Também na minha estante',
  tradingClockDesc:
    'Um relógio para o mercado: mostra se cada bolsa está aberta neste momento.',
  perritoDesc:
    'Um cuidador de tempo de tela com cachorrinho. Um cãozinho te faz companhia enquanto você navega e lembra com carinho de fazer uma pausa.',

  recipeTitle: 'A receita do gazpacho',
  recipeIntro:
    'O gazpacho é uma sopa fria da Andaluzia, na Espanha, melhor no verão. O preparo é simples. O que realmente importa são tomates bem maduros.',
  recipeIngredients: 'Ingredientes',
  recipeServes: 'Serve 4 pessoas',
  ingredientTomatoes: 'Tomates bem maduros',
  ingredientCucumber: 'Pepino',
  ingredientPepper: 'Pimentão vermelho',
  ingredientGarlic: 'Alho',
  ingredientBread: 'Pão de um dia, sem casca',
  ingredientOil: 'Azeite de oliva extra virgem',
  ingredientVinegar: 'Vinagre de Jerez',
  ingredientSalt: 'Sal',
  amountToTaste: 'a gosto',
  amountVinegar: '2 colheres de sopa',
  ingredientWater: 'Água com gelo, se quiser mais ralo',
  recipeToppings:
    'Para servir, se quiser: tomate, pepino e pimentão em cubinhos, croutons, ovo cozido picado e um fio de azeite.',
  recipeSteps: 'Modo de preparo',
  stepTomatoes:
    'Faça um corte em cruz no topo dos tomates, escalde por 30 segundos em água fervente e passe para água fria. Retire a pele e as sementes, e pique.',
  stepVegetables:
    'Descasque o pepino e corte. Limpe o pimentão das sementes e do miolo, e corte. Descasque o alho.',
  stepBread:
    'Rasgue o pão em pedaços, deixe de molho em água até amolecer e esprema bem.',
  stepBlend:
    'Coloque o tomate, o pepino, o pimentão, o alho e o pão no liquidificador com o sal e o vinagre. Bata primeiro em velocidade baixa.',
  stepOil:
    'Acrescente o azeite aos poucos e continue batendo até a sopa ficar lisa e com a cor uniforme.',
  stepAdjust:
    'Adicione água com gelo até chegar à consistência que você gostar. Para uma textura mais fina, passe por uma peneira fina.',
  stepSeason: 'Prove e ajuste o sal e o vinagre.',
  stepChill: 'Leve à geladeira por pelo menos 2 horas. Ela deve estar bem gelada na hora de comer.',
  stepServe:
    'Sirva os acompanhamentos em tigelinhas, para cada um colocar o que quiser à mesa.',

  notifyFocusDone: 'Sessão de foco concluída',
  notifyBreakOver: 'Pausa encerrada',
  notifyBreakNext: 'Hora de uma pausa curta.',
  notifyBreakLong: 'Hora de uma pausa longa.',
  notifyReadyNext: 'Pronto para a próxima sessão de foco.',
};
