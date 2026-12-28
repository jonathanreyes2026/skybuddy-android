/**
 * Datos estáticos de mundos, personajes, accesorios, estelas, logros y estado inicial de SKYBUDDY.
 */
(function () {
    const WORLDS = [
      {
        id: 'celestial', name: 'Islas Celestiales',
        desc: 'Castillo flotante, cascadas arcoíris y pilares rúnicos.',
        icon: '🏰', imgId: 'imgCelestial', unlockCost: 0, costType: 'coins', speed: 235, gap: 176,
        sky: ['#3fa7f5', '#7fd4ff', '#d2f2ff'],
        pillarBase: '#bfb199', pillarDark: '#695c48', pillarLight: '#ebe2cf',
        rune: '#3df5ff', moss: '#4cc44b', mossDark: '#236e2c', mote: 'rgba(255,250,210,0.75)'
      },
      {
        id: 'volcano', name: 'Volcán Infernal',
        desc: 'Cascadas de lava, ceniza dorada y basalto volcánico.',
        icon: '🌋', imgId: 'imgVolcano', unlockCost: 45, costType: 'coins', speed: 235, gap: 176,
        sky: ['#2e0e14', '#8f2516', '#ff7b24'],
        pillarBase: '#4d3b3e', pillarDark: '#211517', pillarLight: '#75575c',
        rune: '#ff801f', moss: '#ff5100', mossDark: '#851b00', mote: 'rgba(255,190,85,0.85)'
      },
      {
        id: 'city', name: 'Ciudad Neón',
        desc: 'Rascacielos futuristas, luna brillante y energía cian.',
        icon: '🌃', imgId: 'imgCity', unlockCost: 10, costType: 'gems', speed: 235, gap: 176,
        sky: ['#0b0f3b', '#261c6e', '#7e289c'],
        pillarBase: '#2d3269', pillarDark: '#121536', pillarLight: '#5862ba',
        rune: '#ff4be8', moss: '#3df5ff', mossDark: '#0b758c', mote: 'rgba(130,245,255,0.8)'
      },
      {
        id: 'space', name: 'Espacio Cósmico',
        desc: 'Planeta anillado, nebulosas y estrellas vivas.',
        icon: '🪐', imgId: 'imgSpace', unlockCost: 16, costType: 'gems', speed: 235, gap: 176,
        sky: ['#07071f', '#1c124f', '#512b87'],
        pillarBase: '#3f357a', pillarDark: '#18123b', pillarLight: '#7c6cd1',
        rune: '#ffe45e', moss: '#9f6bff', mossDark: '#4a218f', mote: 'rgba(255,240,175,0.85)'
      },
      {
        id: 'beach', name: 'Playa Tropical',
        desc: 'Brisa marina, sol radiante y mar turquesa.',
        icon: '🏖️', imgId: 'imgBeach', unlockCost: 85, costType: 'coins', speed: 235, gap: 176,
        sky: ['#1e96e8', '#5fd6f2', '#fff0b3'],
        pillarBase: '#d4be8e', pillarDark: '#8c744c', pillarLight: '#f5e7c4',
        rune: '#27f0e6', moss: '#42c466', mossDark: '#1c7840', mote: 'rgba(255,255,220,0.7)'
      },
      {
        id: 'snow', name: 'Cumbre Nevada',
        desc: 'Montañas heladas y columnas de cristal ártico.',
        icon: '🏔️', imgId: 'imgSnow', unlockCost: 140, costType: 'coins', speed: 235, gap: 176,
        sky: ['#245fa6', '#6eb8ed', '#e6f7ff'],
        pillarBase: '#9fd8f5', pillarDark: '#4d82a8', pillarLight: '#e3f7ff',
        rune: '#6ef7ff', moss: '#ffffff', mossDark: '#9bcce8', mote: 'rgba(255,255,255,0.85)'
      }
    ];

    const CHARS = [
      { id: 'skybuddy', name: 'SkyBuddy', desc: 'Héroe azul clásico con gafas de aviador cian y rayo dorado.', icon: '⚡', spriteId: 'imgHero', aura: 'rgba(61,245,255,0.52)', cost: 0, costType: 'coins', body: '#0d6efd', belly: '#ffb703', accent: '#3df5ff', wing: '#ffe599' },
      { id: 'tigris', name: 'Tigris', desc: 'Tigrito bebé alado dorado con ojos brillantes y sonrisa tierna.', icon: '🐯', spriteId: 'imgTigris', aura: 'rgba(255,198,85,0.48)', cost: 0, costType: 'coins', body: '#d97a1f', belly: '#fff2cc', accent: '#6e3a10', wing: '#ffe599' },
      { id: 'pio', name: 'Pío', desc: 'Pollito esponjoso dorado con mejillas sonrosadas y alas suaves.', icon: '🐥', spriteId: 'imgPio', aura: 'rgba(255,228,100,0.48)', cost: 0, costType: 'coins', body: '#e6a817', belly: '#fff9d6', accent: '#ff7b00', wing: '#ffe680' },
      { id: 'lumina', name: 'Lumina', desc: 'Zorrita hada rosada con alas brillantes y ojos mágicos.', icon: '🦊', spriteId: 'imgLumina', aura: 'rgba(255,140,210,0.46)', cost: 0, costType: 'coins', body: '#ff70c6', belly: '#ffe3f5', accent: '#ff2e93', wing: '#ffd6f0' },
      { id: 'cyber', name: 'Cyber Panda', desc: 'Panda futurista con visor holográfico cian y jetpack.', icon: '🐼', spriteId: 'imgCyber', aura: 'rgba(72,240,255,0.46)', cost: 50, costType: 'coins', body: '#2c3d63', belly: '#d7e4ff', accent: '#1d2742', wing: '#5cebff' },
      { id: 'draco', name: 'Draco', desc: 'Dragón bebé carmesí con escamas brillantes y fuego.', icon: '🐲', spriteId: 'imgDraco', aura: 'rgba(255,120,55,0.48)', cost: 10, costType: 'gems', body: '#d62839', belly: '#ffe082', accent: '#ff7b00', wing: '#ffb703' },
      { id: 'mystery', name: 'Estelar', desc: 'Gatito cósmico con constelaciones y aura de luna.', icon: '🌌', spriteId: 'imgEstelar', aura: 'rgba(175,115,255,0.52)', cost: 18, costType: 'gems', body: '#4b2d9f', belly: '#c6f8ff', accent: '#ff52d9', wing: '#ffe45e' },
      { id: 'fenix', name: 'Fénix Dorado', desc: 'Ave legendaria de fuego solar y alas incandescentes.', icon: '🔥', spriteId: 'imgFenix', badge: 'Nuevo', badgeType: 'new', aura: 'rgba(255,160,30,0.55)', cost: 120, costType: 'coins', body: '#ff7b00', belly: '#fff275', accent: '#ff3d00', wing: '#ffbe0b' },
      { id: 'hielo', name: 'Hielo', desc: 'Dragón bebé de cristal ártico y aliento helado.', icon: '❄️', spriteId: 'imgHielo', badge: 'Nuevo', badgeType: 'new', aura: 'rgba(100,220,255,0.55)', cost: 25, costType: 'gems', body: '#1992e6', belly: '#e3f7ff', accent: '#7cf7ff', wing: '#a8e6ff' },
      { id: 'arcoiris', name: 'Arcoíris', desc: 'Unicornio bebé alado con crin mágica multicolor.', icon: '🦄', spriteId: 'imgArcoiris', badge: 'Nuevo', badgeType: 'new', aura: 'rgba(255,170,245,0.55)', cost: 30, costType: 'gems', body: '#f0b8ff', belly: '#ffffff', accent: '#ffe45e', wing: '#9bf6ff' },
      { id: 'galaxia', name: 'Galaxia', desc: 'Lobo estelar con gema cósmica y alas nebulosas.', icon: '🌠', spriteId: 'imgGalaxia', badge: 'Nuevo', badgeType: 'new', aura: 'rgba(130,100,255,0.58)', cost: 150, costType: 'coins', body: '#3b1e8a', belly: '#d8e4ff', accent: '#5cf2ff', wing: '#b89eff' },
      { id: 'leon', name: 'León Real', desc: 'León alado legendario con corona real y zafiro.', icon: '👑', spriteId: 'imgLeon', badge: 'Legendario', badgeType: 'legendary', aura: 'rgba(255,215,65,0.62)', cost: 60, costType: 'gems', body: '#d98a1c', belly: '#fff0bd', accent: '#ffd700', wing: '#fff8db' },
      { id: 'aqua', name: 'Aqua', desc: 'Dragón legendario del océano con alas de agua cristalina.', icon: '💧', spriteId: 'imgAqua', badge: 'Legendario', badgeType: 'legendary', aura: 'rgba(30,240,230,0.58)', cost: 80, costType: 'gems', body: '#00a8c6', belly: '#d9fffc', accent: '#3df5ff', wing: '#82f7ff' }
    ];

    const ACCESSORIES = [
      { id: 'goggles', name: 'Gafas Aviador', desc: 'Lentes celestes clásicos de piloto.', icon: '🥽', cost: 0, costType: 'coins' },
      { id: 'headphones', name: 'Audífonos Gamer', desc: 'Estilo musical naranja y violeta.', icon: '🎧', cost: 35, costType: 'coins' },
      { id: 'cap', name: 'Gorra Rayo', desc: 'Gorra morada con rayo dorado.', icon: '🧢', cost: 65, costType: 'coins' },
      { id: 'angelwings', name: 'Alas Celestiales', desc: 'Alas luminosas de cristal puro.', icon: '🪽', cost: 10, costType: 'gems' },
      { id: 'none', name: 'Sin accesorio', desc: 'Aspecto natural limpio.', icon: '🚫', cost: 0, costType: 'coins' }
    ];

    const TRAILS = [
      { id: 'spark', name: 'Chispas Celestiales', desc: 'Estela brillante celeste y dorada.', icon: '✨', cost: 0, costType: 'coins', colors: ['#7cf7ff', '#ffffff', '#ffcb52'] },
      { id: 'fire', name: 'Estela Solar', desc: 'Rastro dorado de alta energía.', icon: '🔥', cost: 40, costType: 'coins', colors: ['#fff078', '#ff8811', '#ff4d29'] },
      { id: 'neon', name: 'Pulso Neón', desc: 'Cinta cibernética fucsia y cian.', icon: '💜', cost: 8, costType: 'gems', colors: ['#ff4be8', '#3df5ff', '#b37dff'] },
        { id: 'rainbow', name: 'Arcoíris Mágico', desc: 'Colores vibrantes en cada aleteo.', icon: '🌈', cost: 55, costType: 'coins', colors: ['#ff4b5c', '#ffe45e', '#43f08c', '#3df5ff', '#b37dff'] },
        { id: 'ice', name: 'Escarcha Ártica', desc: 'Cristales helados y destellos azules.', icon: '❄️', cost: 60, costType: 'coins', colors: ['#e3f7ff', '#7cf7ff', '#3da5ff'] },
        { id: 'cosmic', name: 'Polvo Cósmico', desc: 'Estrellas doradas sobre estela violeta.', icon: '🌠', cost: 12, costType: 'gems', colors: ['#ffe45e', '#c77dff', '#5cf2ff'] }
    ];

   const EVENTS = [
       { id: 'castillo_20', name: 'Torneo del Castillo Celeste', desc: 'Acumula 20 puntos entre partidas.', icon: '👑', stat: 'eventProgress', target: 20, rewardGems: 10, rewardCoins: 0, rewardStars: 2 },
       { id: 'fiebre_monedas', name: 'Fiebre de Monedas', desc: 'Reúne 50 monedas en total.', icon: '🪙', stat: 'totalCoinsEarned', target: 50, rewardGems: 0, rewardCoins: 60, rewardStars: 0 },
       { id: 'maestro_pulso', name: 'Festival del Viento', desc: 'Usa Pulso de Viento 10 veces.', icon: '💨', stat: 'totalPulses', target: 10, rewardGems: 8, rewardCoins: 0, rewardStars: 0 },
       { id: 'explorador_8', name: 'Maratón Aéreo', desc: 'Completa 8 partidas en cualquier mundo.', icon: '🚀', stat: 'totalRuns', target: 8, rewardGems: 0, rewardCoins: 75, rewardStars: 1 },
       { id: 'leyenda_15', name: 'Desafío de Leyendas', desc: 'Alcanza 15 puntos en una sola partida.', icon: '⭐', stat: 'bestScore', target: 15, rewardGems: 15, rewardCoins: 0, rewardStars: 3 }
       ];
    const ACHIEVEMENTS = [
      { id: 'first', name: 'Primer Vuelo', desc: 'Pasa tu primer pilar rúnico.', icon: '🐣', target: 1, stat: 'bestScore', reward: 20, rType: 'coins' },
      { id: 'sky10', name: 'Piloto Celeste', desc: 'Llega a 10 puntos en una partida.', icon: '⭐', target: 10, stat: 'bestScore', reward: 35, rType: 'coins' },
      { id: 'sky23', name: 'Racha Épica', desc: 'Alcanza 23 puntos en una partida.', icon: '🏆', target: 23, stat: 'bestScore', reward: 8, rType: 'gems' },
      { id: 'coins60', name: 'Cazador de Rayos', desc: 'Reúne 60 monedas en total.', icon: '🪙', target: 60, stat: 'totalCoinsEarned', reward: 5, rType: 'gems' },
      { id: 'pulse8', name: 'Pulso Maestro', desc: 'Usa Pulso de Viento 8 veces.', icon: '💨', target: 8, stat: 'totalPulses', reward: 40, rType: 'coins' }
    ];

    const defaultState = {
      stars: 4, coins: 26, gems: 5, bestScore: 0,
      totalCoinsEarned: 26, totalGemsEarned: 5, totalPulses: 0, totalRuns: 0,
      selectedWorld: 'celestial', selectedChar: 'skybuddy', selectedAcc: 'goggles', selectedTrail: 'spark',
      unlockedWorlds: ['celestial'], unlockedChars: ['skybuddy', 'tigris', 'pio', 'lumina'], unlockedAcc: ['goggles', 'none'], unlockedTrails: ['spark'],
      claimedChallenges: [], claimedAchievements: [], claimedEvents: [], claimedEvents: [], eventProgress: 0, eventClaimed: false,
      soundOn: true, musicOn: true, easyMode: false
    };


  window.SKYBUDDY_DATA = {
    WORLDS,
    CHARS,
    ACCESSORIES,
    TRAILS, EVENTS,
    ACHIEVEMENTS,
    defaultState
  };
})();
