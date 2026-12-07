/** Español */

import type { Messages } from '../i18n.js';

export const es: Messages = {
  phaseFocus: 'Concentración',
  phaseShortBreak: 'Descanso corto',
  phaseLongBreak: 'Descanso largo',
  paused: 'En pausa',
  start: 'Empezar',
  pause: 'Pausar',
  resume: 'Continuar',
  resetAction: 'Reiniciar',
  skipAction: 'Saltar fase',
  settingsHistory: 'Ajustes e historial',
  tomatoesToday: '{n} tomates hoy',
  todayCount: '{n} hoy',
  toLongBreak: 'Faltan {n} para el descanso largo',
  longBreakNow: 'Descanso largo',
  cycleProgress: '{done} de {total} sesiones completadas en este ciclo',

  optionsTitle: 'Gazpacho — Ajustes e historial',
  brandTagline: 'Una sopa de tomate fría. El mismo tomate, servido frío.',
  intervals: 'Intervalos',
  soundAlerts: 'Sonido y avisos',
  history: 'Historial',
  about: 'Acerca de',
  language: 'Idioma',

  focusLength: 'Duración de la concentración',
  shortBreak: 'Descanso corto',
  longBreak: 'Descanso largo',
  longBreakEvery: 'Descanso largo cada',
  minutesUnit: 'min',
  sessionsUnit: 'sesiones',
  intervalsHint:
    'La concentración, el descanso corto y el largo pueden durar entre 1 y 1440 minutos. El descanso largo puede llegar cada 1–24 sesiones.',

  tickSound: 'Tic tac mientras te concentras',
  tickVolume: 'Volumen del tic tac',
  chime: 'Campanilla',
  preview: 'Escuchar',
  chimeOnEnd: 'Campanilla al terminar una fase',
  notificationOnEnd: 'Notificación de escritorio al terminar una fase',
  autoStartNext: 'Empezar la siguiente fase automáticamente',

  statToday: 'hoy',
  statWeek: 'últimos 7 días',
  statMonth: 'este mes',
  statFocusMonth: 'concentración este mes',
  last14Days: 'Últimos 14 días',
  sessionsPerDay: 'Sesiones de concentración completadas por día',
  exportCsv: 'Exportar CSV',
  exportJson: 'Exportar JSON',
  importBackup: 'Importar copia de seguridad',
  historyNote:
    'El historial solo existe en este dispositivo. Exporta una copia antes de borrar los datos del sitio o cambiar de ordenador. Nada se sube nunca.',
  dangerZone: 'Zona de peligro',
  deleteWarning: 'Borrar el historial no se puede deshacer. Exporta una copia primero.',
  deleteAll: 'Borrar todo el historial',

  saved: 'Guardado',
  exportedCsv: 'Se exportaron {n} sesiones como CSV',
  exportedJson: 'Se exportaron {n} sesiones como JSON',
  importedNew: 'Se importaron {n} sesiones nuevas{skipped}.',
  importedNone: 'Esas {n} sesiones ya están en tu historial. No hay nada que añadir.',
  unreadableFile: 'Ese archivo no contenía sesiones legibles. No se cambió nada.',
  tooLargeFile:
    'Ese archivo ocupa {mb} MB, demasiado para una copia de Gazpacho. No se cambió nada.',
  historyDeleted: 'Historial borrado.',
  confirmDelete:
    '¿Borrar todo el historial de Gazpacho en este dispositivo? No se puede deshacer. Exporta una copia antes si crees que la querrás.',

  aboutBody:
    'Gazpacho es gratis y de código abierto (MIT). Sin cuenta, sin anuncios, sin rastreo, y el historial nunca se venderá.',
  aboutPermissions:
    'Permisos: alarms (sonar a tiempo aunque Chrome suspenda la extensión), storage (tus ajustes e historial, en tu dispositivo), notifications (avisar cuando termina una sesión), offscreen (reproducir sonido en Manifest V3). Sin acceso a tus pestañas ni a tu historial de navegación.',
  trademark:
    'Pomodoro® es una marca registrada de Francesco Cirillo. Gazpacho no está afiliado, respaldado ni patrocinado por Francesco Cirillo.',
  versionLine: 'Versión {v} · Licencia MIT · github.com/tan-yang/gazpacho',

  authorZoneTitle: 'Del autor, enlaces y una receta',
  devNoteTitle: 'Una nota del autor',
  devNoteIntro:
    'Hago Gazpacho en mi tiempo libre, así que avanza despacio y hace poco. Que haga poco es a propósito.',
  devNotePrivacy:
    'Sin cuenta, sin anuncios, sin rastreo. No sé cuántas veces lo usas ni en qué días te concentras. El historial se queda en tu navegador, y puedes exportarlo y llevártelo.',
  devNoteFeatures:
    'Hay cosas que no pienso hacer: rachas, insignias, clasificaciones. Suelen hacer que la gente mire los números en vez de terminar el trabajo.',
  devNotePermissions:
    'Los permisos que pide están explicados arriba. No lee tus pestañas ni tu historial de navegación.',
  devNoteSupport: 'Si te ayudó a perder la concentración alguna vez menos, invítame a un café',
  recommendTitle: 'También en mi estantería',
  tradingClockDesc:
    'Un reloj para el mercado: muestra si cada bolsa está abierta ahora mismo.',
  perritoDesc:
    'Un cuidador del tiempo de pantalla con perrito. Un perrito te acompaña mientras navegas y te recuerda con suavidad que descanses.',

  recipeTitle: 'La receta del gazpacho',
  recipeIntro:
    'El gazpacho es una sopa fría de Andalucía, en España, y en verano es cuando más se disfruta. La preparación es sencilla. Lo único que de verdad importa es que los tomates estén maduros.',
  recipeIngredients: 'Ingredientes',
  recipeServes: 'Para 4 personas',
  ingredientTomatoes: 'Tomates maduros',
  ingredientCucumber: 'Pepino',
  ingredientPepper: 'Pimiento rojo',
  ingredientGarlic: 'Ajo',
  ingredientBread: 'Pan del día anterior, sin corteza',
  ingredientOil: 'Aceite de oliva virgen extra',
  ingredientVinegar: 'Vinagre de Jerez',
  ingredientSalt: 'Sal',
  amountToTaste: 'al gusto',
  amountVinegar: '2 cucharadas',
  ingredientWater: 'Agua helada, si quieres que quede más ligero',
  recipeToppings:
    'Para servir, si te apetece: tomate, pepino y pimiento en dados, picatostes, huevo cocido picado y un poco de aceite de oliva.',
  recipeSteps: 'Preparación',
  stepTomatoes:
    'Haz una cruz en la base de los tomates, escáldalos 30 segundos en agua hirviendo y pásalos a agua fría. Pélalos, quítales las semillas y córtalos.',
  stepVegetables:
    'Pela el pepino y córtalo. Limpia el pimiento de semillas y nervios y córtalo. Pela el ajo.',
  stepBread:
    'Trocea el pan, remójalo en agua hasta que se ablande y escúrrelo bien.',
  stepBlend:
    'Pon el tomate, el pepino, el pimiento, el ajo y el pan en la batidora con la sal y el vinagre. Empieza a velocidad baja.',
  stepOil:
    'Añade el aceite poco a poco y sigue batiendo hasta que la sopa quede fina y de color uniforme.',
  stepAdjust:
    'Añade agua helada hasta que la textura te guste. Si la quieres más fina, pásala por un colador fino.',
  stepSeason: 'Prueba y ajusta la sal y el vinagre.',
  stepChill: 'Déjalo en la nevera al menos 2 horas. Debe estar bien frío al comerlo.',
  stepServe:
    'Sirve los acompañamientos en cuencos pequeños para que cada uno se ponga lo que quiera en la mesa.',

  notifyFocusDone: 'Sesión de concentración completada',
  notifyBreakOver: 'Descanso terminado',
  notifyBreakNext: 'Toca un descanso corto.',
  notifyBreakLong: 'Toca un descanso largo.',
  notifyReadyNext: 'Listo para la siguiente sesión de concentración.',
};
