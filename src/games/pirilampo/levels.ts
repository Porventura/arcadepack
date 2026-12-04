import type { PirilampoAudio } from './audio';
import { spawnBoss } from './bosses';
import { GROUND, W } from './constants';
import { spawnEnemy } from './entities';
import type { ItemKind, LevelEvent, PirilampoState } from './types';

export function buildLevel(G: PirilampoState, lv: 1 | 2 | 3, audio: PirilampoAudio): LevelEvent[] {
  const ev: LevelEvent[] = [];
  const at = (s: number, f: () => void) => ev.push({ t: Math.round(s * 60), f });
  const row = (s: number, n: number, gap: number, f: (i: number) => void) => {
    for (let i = 0; i < n; i++) at(s + i * gap, () => f(i));
  };

  const mosq = (y: number, amp = 30, ph = 0) => spawnEnemy(G, 'mosq', { y, by: y, amp, ph });
  const vespa = (y: number) => spawnEnemy(G, 'vespa', { y });
  const beetle = (y: number) => spawnEnemy(G, 'beetle', { y, by: y, x: W + 50 });
  const spider = (ty: number) => spawnEnemy(G, 'spider', { x: W + 20, y: -20, ty, ph: 0, st: 0 });
  const snail = () => spawnEnemy(G, 'snail', { y: GROUND - 16 });
  const moth = (y: number, d: number) => spawnEnemy(G, 'moth', { y, d, ang: Math.PI, turned: 0 });
  const carrier = (y: number, kind: ItemKind) => spawnEnemy(G, 'carrier', { y, by: y, drop: kind });
  const ladybug = (y: number) => spawnEnemy(G, 'ladybug', { y, by: y });
  const dragonfly = (y: number) => spawnEnemy(G, 'dragonfly', { y });
  const bumblebee = (y: number) => spawnEnemy(G, 'bumblebee', { y, by: y });
  const mantis = () => spawnEnemy(G, 'mantis', { y: GROUND - 20 });
  const bat = (y: number, amp = 170) => spawnEnemy(G, 'bat', { y, by: y, amp });
  const caterpillar = () => spawnEnemy(G, 'caterpillar', { y: GROUND - 15 });

  if (lv === 1) {
    row(1.5, 5, 0.3, i => mosq(150, 30, i * 0.5));
    row(5, 5, 0.3, i => mosq(370, 30, i * 0.5));
    at(8.5, () => carrier(200, 'P'));
    at(10.5, () => vespa(130));
    at(11.5, () => vespa(390));
    row(15, 5, 0.28, i => mosq(120, 42, i * 0.6));
    row(16.5, 5, 0.28, i => mosq(390, 42, i * 0.6));
    at(19.5, snail);
    at(21, () => spider(170));
    row(24, 6, 0.22, () => moth(95, 1));
    at(28, () => ladybug(220));
    at(31, () => carrier(310, 'S'));
    at(33, () => beetle(250));
    at(37, () => vespa(100));
    at(37.6, () => vespa(260));
    at(38.2, () => vespa(420));
    at(41, () => spider(150));
    at(42, snail);
    at(43, () => spider(280));
    at(45, () => bumblebee(110));
    at(46, () => carrier(240, 'E'));
    row(48, 8, 0.24, i => mosq(250, 115, i * 0.45));
    at(53, () => beetle(160));
    at(54.5, () => ladybug(350));
    row(57.5, 6, 0.22, () => moth(GROUND - 65, -1));
    at(61, () => carrier(190, 'B'));
    at(63, () => vespa(140));
    at(63.6, () => vespa(360));
    at(64.5, () => beetle(260));
    at(68, () => {
      G.warn = 200;
      audio.sfx.warn();
    });
    at(72, () => spawnBoss(G, 1));
  } else if (lv === 2) {
    row(1.5, 4, 0.35, i => dragonfly(110 + i * 95));
    at(5.5, () => carrier(180, 'P'));
    at(7, () => bumblebee(105));
    at(8.5, () => bumblebee(145));
    at(11, mantis);
    at(13, mantis);
    row(15.5, 6, 0.26, i => mosq(240, 120, i * 0.5));
    at(19, () => ladybug(160));
    at(20, () => ladybug(360));
    at(23, () => carrier(260, 'E'));
    row(25, 5, 0.3, i => dragonfly(410 - i * 70));
    at(29, () => spider(160));
    at(30, () => spider(280));
    at(31, snail);
    at(33.5, () => beetle(210));
    at(35, () => vespa(130));
    at(35.5, () => vespa(390));
    at(38.5, () => carrier(210, 'S'));
    at(40, caterpillar);
    at(43, () => bumblebee(115));
    at(44, mantis);
    row(47, 7, 0.22, () => moth(95, 1));
    row(49, 7, 0.22, () => moth(GROUND - 65, -1));
    at(53, () => ladybug(250));
    at(54, () => beetle(140));
    at(55.5, () => beetle(380));
    at(59, () => carrier(180, 'B'));
    row(61, 5, 0.35, i => dragonfly(100 + (i % 3) * 140));
    at(65, mantis);
    at(66, () => bumblebee(120));
    at(67, () => carrier(310, 'P'));
    at(71, () => {
      G.warn = 200;
      audio.sfx.warn();
    });
    at(75, () => spawnBoss(G, 2));
  } else {
    row(1.5, 5, 0.32, i => bat(95, 140 + i * 30));
    at(5.5, () => carrier(220, 'E'));
    at(7, caterpillar);
    at(9, () => ladybug(170));
    at(10, () => ladybug(340));
    row(13, 5, 0.28, i => dragonfly(120 + i * 75));
    at(17, () => spider(160));
    at(18, () => spider(260));
    at(19, () => spider(350));
    at(22, () => carrier(250, 'P'));
    at(24, () => beetle(160));
    at(25, () => beetle(360));
    at(28, mantis);
    at(29.5, mantis);
    at(31, () => bumblebee(110));
    row(34, 6, 0.25, () => bat(90, 210));
    at(38.5, () => carrier(190, 'B'));
    row(40.5, 6, 0.22, () => moth(95, 1));
    row(42, 6, 0.22, () => moth(GROUND - 65, -1));
    at(46, caterpillar);
    at(47.5, () => vespa(120));
    at(48, () => vespa(260));
    at(48.5, () => vespa(400));
    at(52, () => ladybug(150));
    at(53, () => ladybug(350));
    at(54, () => beetle(250));
    at(58, () => carrier(290, 'E'));
    row(60, 6, 0.28, i => dragonfly(100 + (i % 4) * 95));
    at(64, () => bumblebee(105));
    at(65, mantis);
    at(66.5, () => bat(100, 190));
    at(67.5, () => bat(100, 240));
    at(70, () => carrier(200, 'P'));
    at(75, () => {
      G.warn = 200;
      audio.sfx.warn();
    });
    at(79, () => spawnBoss(G, 3));
  }

  ev.sort((a, b) => a.t - b.t);
  return ev;
}
