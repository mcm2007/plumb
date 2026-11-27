/**
 * Lightweight bilingual i18n for PLUMB (Portuguese PT-PT + English EN).
 * Auto-detects browser language on first visit; persists manual toggle in localStorage.
 */

const LANG_STORAGE_KEY = 'plumb_lang_v1';

export function detectInitialLang() {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'pt' || saved === 'en') return saved;
  } catch {
    // ignore
  }
  if (typeof navigator !== 'undefined' && navigator.language) {
    return navigator.language.toLowerCase().startsWith('pt') ? 'pt' : 'en';
  }
  return 'en';
}

export function saveLang(lang) {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // ignore
  }
}

export const DICT = {
  pt: {
    layers: (n) => `${n} camadas`,
    dragHintPrefix: 'Arrasta as pegas para ajustar · Total sempre',
    confirm: 'Confirmar',
    measuring: 'A medir...',
    loadingPuzzle: 'A calibrar o puzzle do dia...',
    errorTitle: 'Algo desequilibrou',
    tryAgain: 'Tentar novamente',
    next: 'Seguinte',
    summary: 'Resumo',
    betterThanPrefix: 'Melhor do que',
    betterThanSuffix: 'dos jogadores hoje',
    source: 'Fonte',
    round: 'Ronda',
    streak: 'Série',
    best: 'Melhor',
    gems: 'Gemas',
    gemSingular: 'Gema',
    gemPlural: 'Gemas',
    shareResult: 'Partilhar Resultado',
    shareCopied: 'Resultado copiado (sem spoilers)!',
    exploreArchive: 'Explorar Arquivo',
    todayPuzzle: 'Puzzle de Hoje',
    reviewRounds: 'Rever Rondas',
    archiveTitle: 'Arquivo PLUMB',
    loadingArchive: 'A carregar puzzles anteriores...',
    todayBadge: 'Hoje',
    play: 'Jogar',
    howToTitle: 'Como jogar PLUMB',
    howToSubtitle: '5 objetos por dia · de 2 a 6 camadas',
    howToStep1: 'Arrasta as divisórias para cima e para baixo dentro do objeto até acertares na composição real de cada camada (soma sempre 100%).',
    howToStep2: 'Caça à Gema: cada ronda esconde uma camada surpreendente. Se acertares com erro ≤ 2%, desbloqueias o selo 💎 PLUMB.',
    howToStep3: 'Dificuldade crescente: começas com 2 camadas na Ronda 1 e cada ronda adiciona mais uma categoria até às 6 camadas na Ronda 5!',
    tierPlumb: 'Plumb',
    tierPlumbTotal: 'Plumb Absoluto',
    tierDialed: 'Calibrado',
    tierClose: 'Próximo',
    tierOff: 'Desequilibrado',
    tierOffShort: 'Desvio',
    letsGo: 'Vamos calibrar!',
    backToTodayTitle: 'Voltar ao puzzle de hoje',
    archiveAria: 'Arquivo de puzzles',
    helpAria: 'Como jogar',
    closeAria: 'Fechar',
    streakTitle: (n) => `Série atual: ${n} ${n === 1 ? 'dia' : 'dias'}`,
    consentText: 'Usamos Google Analytics para perceber que rondas são mais divertidas. Sem anúncios nem perfis pessoais.',
    consentDecline: 'Recusar',
    consentAccept: 'Aceitar',
    months: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'],
    shareLayerShort: 'c',
  },
  en: {
    layers: (n) => `${n} layers`,
    dragHintPrefix: 'Drag handles to adjust · Total always',
    confirm: 'Confirm',
    measuring: 'Measuring...',
    loadingPuzzle: 'Calibrating today’s puzzle...',
    errorTitle: 'Something went off balance',
    tryAgain: 'Try again',
    next: 'Next',
    summary: 'Summary',
    betterThanPrefix: 'Better than',
    betterThanSuffix: 'of players today',
    source: 'Source',
    round: 'Round',
    streak: 'Streak',
    best: 'Best',
    gems: 'Gems',
    gemSingular: 'Gem',
    gemPlural: 'Gems',
    shareResult: 'Share Result',
    shareCopied: 'Result copied (spoiler-free)!',
    exploreArchive: 'Explore Archive',
    todayPuzzle: 'Today’s Puzzle',
    reviewRounds: 'Review Rounds',
    archiveTitle: 'PLUMB Archive',
    loadingArchive: 'Loading past puzzles...',
    todayBadge: 'Today',
    play: 'Play',
    howToTitle: 'How to play PLUMB',
    howToSubtitle: '5 objects a day · 2 to 6 layers',
    howToStep1: 'Drag the dividers up and down inside the object until you match the real composition of each layer (always totals 100%).',
    howToStep2: 'Gem Hunt: every round hides one surprising layer. Nail it within ≤ 2% error to unlock the 💎 PLUMB badge.',
    howToStep3: 'Rising challenge: start with 2 layers in Round 1 and add one new layer each round up to 6 layers in Round 5!',
    tierPlumb: 'Plumb',
    tierPlumbTotal: 'Pure Plumb',
    tierDialed: 'Dialed In',
    tierClose: 'Close',
    tierOff: 'Off Balance',
    tierOffShort: 'Off',
    letsGo: 'Let’s calibrate!',
    backToTodayTitle: 'Back to today’s puzzle',
    archiveAria: 'Puzzle archive',
    helpAria: 'How to play',
    closeAria: 'Close',
    streakTitle: (n) => `Current streak: ${n} ${n === 1 ? 'day' : 'days'}`,
    consentText: 'We use Google Analytics to see which rounds are most fun. No ads and no personal tracking.',
    consentDecline: 'Decline',
    consentAccept: 'Accept',
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    shareLayerShort: 'L',
  },
};

export function getDict(lang) {
  return DICT[lang === 'en' ? 'en' : 'pt'];
}
