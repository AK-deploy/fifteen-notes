// Public-domain melodies. "from" says where the notes were read.
// WP = the score printed on that tune's English Wikipedia page (checked 28 Dec 2026).
// ME = written out from memory of the common version, not checked against a score.
import { parse } from './parse.mjs';

const T = [
  // ── the eight I worked on ──────────────────────────────────────────────
  { id: 'auld-lang-syne', title: 'Auld Lang Syne', set: 'work', from: 'WP', bpm: 92, start: "c'",
    s: `c4 | f4. f8 f4 a4 | g4. f8 g4 a4 | f4. f8 a4 c4 | d2. d4 | c4. a8 a4 f4 | g4. f8 g4 a4 | f4. d8 d4 c4 | f2.` },
  { id: 'twinkle', title: 'Twinkle, Twinkle', set: 'work', from: 'WP', bpm: 96, start: "c'",
    s: `c4 c g' g a a g2 | f4 f e e d d c2 | g'4 g f f e e d2 | g4 g f f e e d2 | c4 c g' g a a g2 | f4 f e e d d c2` },
  { id: 'ode-to-joy', title: 'Ode to Joy', set: 'work', from: 'WP', bpm: 104, start: "c'",
    s: `b'4 b c d | d c b a | g g a b | b4. a8 a2 | b4 b c d | d c b a | g g a b | a4. g8 g2` },
  { id: 'happy-birthday', title: 'Happy Birthday', set: 'work', from: 'WP', bpm: 92, start: "c'",
    s: `d8. d16 | e4 d g | fis2 d8. d16 | e4 d a' | g2 d8. d16 | d'4 b g | fis e c'8. c16 | b4 g a | g2` },
  { id: 'fur-elise', title: 'Für Elise', set: 'work', from: 'WP', bpm: 66, start: "c''",
    s: `e'16 dis | e dis e b d c | a8 r16 c, e a | b8 r16 e, gis b | c8 r16 e, e' dis | e dis e b d c | a8` },
  { id: 'greensleeves', title: 'Greensleeves', set: 'work', from: 'ME', bpm: 76, start: "c''",
    s: `a8 | c4 d8 e8. f16 e8 | d4 b8 g8. a16 b8 | c4 a8 a8. gis16 a8 | b4 gis8 e4 a8 | c4 d8 e8. f16 e8 | d4 b8 g8. a16 b8 | c8. b16 a8 gis8. fis16 gis8 | a4. a4` },
  { id: 'jingle-bells', title: 'Jingle Bells', set: 'work', from: 'ME', bpm: 112, start: "c'",
    s: `e4 e e2 | e4 e e2 | e4 g c,4. d8 | e1 | f4 f f4. f8 | f4 e e e8 e | e4 d d e | d2 g2 | e4 e e2 | e4 e e2 | e4 g c,4. d8 | e1 | f4 f f4. f8 | f4 e e e8 e | g4 g f d | c1` },
  { id: 'mountain-king', title: 'Hall of the Mountain King', set: 'work', from: 'WP', bpm: 92, start: 'd',
    s: `b,8 cis d e fis d fis4 | eis8 cis eis4 e8 c e4 | b8 cis d e fis d fis b | a fis d fis a4 r4` },
  // ── the eight I kept back until the fixes were done ────────────────────
  { id: 'amazing-grace', title: 'Amazing Grace', set: 'held', from: 'WP', bpm: 80, start: "c''",
    s: `d,4 | g2 b8 g | b2 a4 | g2 e4 | d2 d4 | g2 b8 g | b2 a4 | d2 b4 | d4. b8 d b | g2 d4 | e4. g8 g e | d2 d4 | g2 b8 g | b2 a4 | g2.` },
  { id: 'frere-jacques', title: 'Frère Jacques', set: 'held', from: 'WP', bpm: 104, start: "c'",
    s: `f4 g a f | f g a f | a bes c2 | a4 bes c2 | c8 d c bes a4 f | c'8 d c bes a4 f | f c f2 | f4 c f2` },
  { id: 'brahms-lullaby', title: "Brahms's Lullaby", set: 'held', from: 'WP', bpm: 72, start: "g'",
    s: `g8 g | bes4. g8 g4 | bes r g8 bes | es4 d4. c8 | c4 bes f8 g | aes4 f f8 g | aes4 r f8 aes | d c bes4 d | es r es,8 es | es'2 c8 aes | bes2 g8 es | aes4 bes c | bes2 es,8 es | es'2 c8 aes | bes2 g8 es | aes4 g f | es2` },
  { id: 'silent-night', title: 'Silent Night', set: 'held', from: 'WP', bpm: 60, start: "c''",
    s: `a8. b16 a8 fis4. | a8. b16 a8 fis4. | e'4 e8 cis4. | d4 d8 a4. | b4 b8 d8. cis16 b8 | a8. b16 a8 fis4. | b4 b8 d8. cis16 b8 | a8. b16 a8 fis4. | e'4 e8 g8. e16 cis8 | d4. fis4. | d8. a16 fis8 a8. g16 e8 | d4.` },
  { id: 'scarborough-fair', title: 'Scarborough Fair', set: 'held', from: 'ME', bpm: 96, start: "c'",
    s: `d2 d4 | a'2 a4 | e4. f8 e4 | d2. | r4 a' c | d2 c4 | a b g | a2.` },
  { id: 'korobeiniki', title: 'Korobeiniki', set: 'held', from: 'ME', bpm: 120, start: "c''",
    s: `e'4 b8 c d4 c8 b | a4 a8 c e4 d8 c | b4. c8 d4 e | c a a2 | r8 d4 f8 a4 g8 f | e4. c8 e4 d8 c | b4 b8 c d4 e | c a a r` },
  { id: 'minuet-in-g', title: 'Minuet in G', set: 'held', from: 'WP', bpm: 104, start: "c''",
    s: `d4 g,8 a b c | d4 g, g | e' c8 d e fis | g4 g, g | c d8 c b a | b4 c8 b a g | fis4 g8 a b g | a2.` },
  { id: 'o-tannenbaum', title: 'O Tannenbaum', set: 'held', from: 'WP', bpm: 84, start: "c'",
    s: `d8 | g8. g16 g4 a | b8. b16 b4. b8 | a b c4 fis, | a g r8 d' | d b e4. d8 | d c c4. c8 | c a d4. c8 | c b b4` },
];

export const TUNES = T.map(({ s, start, ...t }) => ({ ...t, ...parse(s, start) }));
export const tune = (id) => {
  const t = TUNES.find((x) => x.id === id);
  if (!t) throw new Error(`no tune called "${id}"`);
  return t;
};
