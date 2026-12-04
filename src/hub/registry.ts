import type { GameDefinition } from '../shared/types';

const PIRILAMPO_SVG = `
<svg viewBox="0 0 360 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Pirilampo">
  <defs>
    <linearGradient id="pSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#6cc7f2"/>
      <stop offset="72%" stop-color="#cfeecb"/>
      <stop offset="100%" stop-color="#f6f3c2"/>
    </linearGradient>
    <radialGradient id="pGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#eaff6e" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#eaff6e" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="360" height="200" fill="url(#pSky)"/>
  <circle cx="305" cy="46" r="24" fill="#fff3a6" stroke="#ffd95e" stroke-width="3"/>
  <path d="M0 154 Q90 124 180 144 T360 136 L360 200 L0 200 Z" fill="#a9dd93"/>
  <path d="M0 170 Q110 148 220 164 T360 158 L360 200 L0 200 Z" fill="#84cb6f"/>
  <rect y="176" width="360" height="24" fill="#5aa648"/>
  <!-- Shots -->
  <ellipse cx="222" cy="96" rx="11" ry="4" fill="#fff06a" stroke="#e08a1e" stroke-width="2"/>
  <ellipse cx="256" cy="84" rx="11" ry="4" transform="rotate(-14 256 84)" fill="#fff06a" stroke="#e08a1e" stroke-width="2"/>
  <ellipse cx="256" cy="108" rx="11" ry="4" transform="rotate(14 256 108)" fill="#fff06a" stroke="#e08a1e" stroke-width="2"/>
  <!-- Firefly -->
  <g transform="translate(132 98) scale(1.45)">
    <circle cx="-17" cy="4" r="30" fill="url(#pGlow)"/>
    <ellipse cx="-15" cy="4" rx="12" ry="9" fill="#eaff6e" stroke="#2b1d3a" stroke-width="3"/>
    <ellipse cx="-4" cy="-14" rx="13" ry="6" transform="rotate(-38 -4 -14)" fill="rgba(255,255,255,0.85)" stroke="#2b1d3a" stroke-width="2"/>
    <ellipse cx="0" cy="2" rx="13" ry="10" fill="#d9523f" stroke="#2b1d3a" stroke-width="3"/>
    <circle cx="13" cy="-3" r="10.5" fill="#7a4b3a" stroke="#2b1d3a" stroke-width="3"/>
    <circle cx="12" cy="-5" r="5.5" fill="#dff6ff" stroke="#2b1d3a" stroke-width="2.5"/>
    <circle cx="20" cy="-4" r="5" fill="#dff6ff" stroke="#2b1d3a" stroke-width="2.5"/>
    <circle cx="13.5" cy="-5" r="2.1" fill="#2b1d3a"/>
    <circle cx="21.2" cy="-4" r="2" fill="#2b1d3a"/>
  </g>
  <!-- Wasp enemy -->
  <g transform="translate(292 98) scale(1.05)">
    <ellipse cx="2" cy="-14" rx="13" ry="5" transform="rotate(-24 2 -14)" fill="rgba(255,255,255,0.8)" stroke="#2b1d3a" stroke-width="2"/>
    <ellipse cx="6" cy="2" rx="15" ry="11" fill="#ffd23f" stroke="#2b1d3a" stroke-width="3"/>
    <rect x="2" y="-8" width="5" height="20" fill="#2b1d3a"/>
    <rect x="11" y="-7" width="5" height="18" fill="#2b1d3a"/>
    <circle cx="-10" cy="-2" r="10" fill="#ffb347" stroke="#2b1d3a" stroke-width="3"/>
    <circle cx="-13" cy="-4" r="4.5" fill="#fff" stroke="#2b1d3a" stroke-width="2"/>
    <circle cx="-14.5" cy="-4" r="2" fill="#2b1d3a"/>
  </g>
</svg>
`;

const BUBBLE_SVG = `
<svg viewBox="0 0 360 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Bubble Shooter">
  <defs>
    <linearGradient id="bBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2b1d52"/>
      <stop offset="100%" stop-color="#193b5e"/>
    </linearGradient>
  </defs>
  <rect width="360" height="200" fill="url(#bBg)"/>
  <!-- Top cluster -->
  <g stroke="#2b1d3a" stroke-width="3">
    <circle cx="96" cy="36" r="20" fill="#ff5d7a"/><circle cx="136" cy="36" r="20" fill="#ff5d7a"/>
    <circle cx="176" cy="36" r="20" fill="#4aa8ff"/><circle cx="216" cy="36" r="20" fill="#ffd84a"/>
    <circle cx="256" cy="36" r="20" fill="#4ce6a0"/>
    <circle cx="116" cy="70" r="20" fill="#ff5d7a"/><circle cx="156" cy="70" r="20" fill="#4aa8ff"/>
    <circle cx="196" cy="70" r="20" fill="#ffd84a"/><circle cx="236" cy="70" r="20" fill="#b77cff"/>
    <circle cx="176" cy="104" r="20" fill="#4aa8ff"/>
  </g>
  <!-- Highlights -->
  <g fill="rgba(255,255,255,0.45)">
    <ellipse cx="90" cy="29" rx="6" ry="3.5" transform="rotate(-30 90 29)"/>
    <ellipse cx="130" cy="29" rx="6" ry="3.5" transform="rotate(-30 130 29)"/>
    <ellipse cx="170" cy="29" rx="6" ry="3.5" transform="rotate(-30 170 29)"/>
    <ellipse cx="210" cy="29" rx="6" ry="3.5" transform="rotate(-30 210 29)"/>
    <ellipse cx="250" cy="29" rx="6" ry="3.5" transform="rotate(-30 250 29)"/>
    <ellipse cx="110" cy="63" rx="6" ry="3.5" transform="rotate(-30 110 63)"/>
    <ellipse cx="150" cy="63" rx="6" ry="3.5" transform="rotate(-30 150 63)"/>
    <ellipse cx="170" cy="97" rx="6" ry="3.5" transform="rotate(-30 170 97)"/>
  </g>
  <!-- Aiming line & shooter -->
  <line x1="180" y1="176" x2="128" y2="96" stroke="#fff06a" stroke-width="3" stroke-dasharray="6 6" opacity="0.8"/>
  <circle cx="180" cy="178" r="18" fill="#ff5d7a" stroke="#2b1d3a" stroke-width="3"/>
  <ellipse cx="174" cy="171" rx="5" ry="3" transform="rotate(-30 174 171)" fill="rgba(255,255,255,0.5)"/>
</svg>
`;

const SUECA_SVG = `
<svg viewBox="0 0 360 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sueca">
  <defs>
    <radialGradient id="felt" cx="50%" cy="45%" r="65%">
      <stop offset="0%" stop-color="#227a52"/>
      <stop offset="100%" stop-color="#114632"/>
    </radialGradient>
  </defs>
  <rect width="360" height="200" fill="url(#felt)"/>
  <ellipse cx="180" cy="104" rx="135" ry="74" fill="none" stroke="rgba(255,230,140,0.22)" stroke-width="3"/>
  <!-- Left Card: 7 de Ouros (Bisca!) -->
  <g transform="translate(148 106) rotate(-14)">
    <rect x="-42" y="-60" width="84" height="120" rx="10" fill="#fffdf7" stroke="#2b1d3a" stroke-width="3.5"/>
    <text x="-31" y="-37" font-family="Fredoka,sans-serif" font-size="22" font-weight="700" fill="#e63946">7</text>
    <path d="M0 -24 L18 0 L0 24 L-18 0 Z" fill="#e63946"/>
    <text x="19" y="51" font-family="Fredoka,sans-serif" font-size="22" font-weight="700" fill="#e63946">7</text>
  </g>
  <!-- Right Card: Ás de Espadas -->
  <g transform="translate(212 104) rotate(12)">
    <rect x="-42" y="-60" width="84" height="120" rx="10" fill="#fffdf7" stroke="#2b1d3a" stroke-width="3.5"/>
    <text x="-31" y="-37" font-family="Fredoka,sans-serif" font-size="22" font-weight="700" fill="#1e1b2e">A</text>
    <path d="M0 -26 C18 -6 22 8 10 14 C4 16 1 12 0 10 C-1 12 -4 16 -10 14 C-22 8 -18 -6 0 -26 Z" fill="#1e1b2e"/>
    <path d="M0 8 L7 24 L-7 24 Z" fill="#1e1b2e"/>
    <text x="17" y="51" font-family="Fredoka,sans-serif" font-size="22" font-weight="700" fill="#1e1b2e">A</text>
  </g>
</svg>
`;

export const GAMES: GameDefinition[] = [
  {
    id: 'pirilampo',
    title: { pt: 'Pirilampo', en: 'Pirilampo' },
    subtitle: { pt: 'Zaragata no Prado', en: 'Meadow Mayhem' },
    description: {
      pt: 'Shoot \'em up horizontal cartoon com 3 níveis, 3 bosses, dificuldades, combos e melhorias entre níveis.',
      en: 'Cartoon horizontal shoot \'em up with 3 levels, 3 bosses, difficulties, combos, and level-up perks.',
    },
    category: 'arcade',
    status: 'playable',
    accent: '#ffd84a',
    badge: { pt: '3 Níveis', en: '3 Levels' },
    controlsHint: {
      pt: 'Teclado, Comando (Gamepad) ou Toque',
      en: 'Keyboard, Gamepad or Touch',
    },
    thumbnailSvg: PIRILAMPO_SVG,
    load: () => import('../games/pirilampo'),
  },
  {
    id: 'bubble-shooter',
    title: { pt: 'Rebenta-Bolhas', en: 'Bubble Shooter' },
    subtitle: { pt: 'Combo & Precisão', en: 'Pop & Drop' },
    description: {
      pt: 'Aponta, faz ricochete nas paredes e rebenta grupos de bolhas em modos Clássico e Níveis.',
      en: 'Aim, bounce off walls, and clear colorful bubble clusters across Endless & Puzzle modes.',
    },
    category: 'puzzle',
    status: 'playable',
    accent: '#4aa8ff',
    badge: { pt: '2 Modos', en: '2 Modes' },
    controlsHint: {
      pt: 'Rato, Toque ou Teclado',
      en: 'Mouse, Touch or Keyboard',
    },
    thumbnailSvg: BUBBLE_SVG,
    load: () => import('../games/bubble-shooter'),
  },
  {
    id: 'sueca',
    title: { pt: 'Sueca', en: 'Sueca' },
    subtitle: { pt: 'Clássico Português 2v2', en: 'Portuguese 2v2 Card Game' },
    description: {
      pt: 'Baralho de 40 cartas, trunfo, assistir ao naipe e parceiro/adversários com IA inteligente.',
      en: 'Authentic 40-card trick-taking game with trumps, suit rules, and smart AI partner & rivals.',
    },
    category: 'cards',
    status: 'playable',
    accent: '#4ce6a0',
    badge: { pt: '2v2 · IA', en: '2v2 · AI' },
    controlsHint: {
      pt: 'Rato ou Toque',
      en: 'Mouse or Touch',
    },
    thumbnailSvg: SUECA_SVG,
    load: () => import('../games/sueca'),
  },
];
