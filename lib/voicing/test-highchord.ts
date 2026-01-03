/**
 * ハイコードの生成状況を確認
 */

import { generateVoicingPool } from './guitarVoicing';
import { buildChordTones } from '../chords/buildChordTones';
import { ChordSpec } from '../chords/chordSpec';
import { getPitchClass, parsePitchSpelling } from '../pitchSpelling';

const STANDARD_TUNING_PC = [4, 9, 2, 7, 11, 4]; // E A D G B E

const testCases: ChordSpec[] = [
  { root: 'C', triad: 'major', seventh: 'none', tensions: [], omits: [] },
  { root: 'G', triad: 'major', seventh: 'none', tensions: [], omits: [] },
  { root: 'A', triad: 'minor', seventh: 'none', tensions: [], omits: [] },
  { root: 'D', triad: 'minor', seventh: 'm7', tensions: [], omits: [] },
];

console.log('=== ハイコード生成状況の分析 ===\n');

testCases.forEach((spec, index) => {
  const name = `${spec.root}${spec.triad === 'minor' ? 'm' : ''}${spec.seventh === 'm7' ? '7' : ''}`;
  console.log(`\n[${index + 1}] ${name}`);

  const chordTones = buildChordTones(spec);
  const rootSpelling = parsePitchSpelling(spec.root);
  const rootPC = getPitchClass(rootSpelling);
  const hasSus = spec.triad === 'sus2' || spec.triad === 'sus4';

  const pool = generateVoicingPool(chordTones, STANDARD_TUNING_PC, rootPC, hasSus, 300, 50);

  // ローコード（全て3フレット以内）
  const lowChords = pool.filter(v =>
    v.positions.every(p => p.fret <= 3)
  );

  // ミドルコード（4-7フレット範囲）
  const midChords = pool.filter(v => {
    const frets = v.positions.map(p => p.fret).filter(f => f > 0);
    if (frets.length === 0) return false;
    const minFret = Math.min(...frets);
    const maxFret = Math.max(...frets);
    return minFret >= 4 && maxFret <= 7;
  });

  // ハイコード（8-12フレット範囲）
  const highChords = pool.filter(v => {
    const frets = v.positions.map(p => p.fret).filter(f => f > 0);
    if (frets.length === 0) return false;
    const minFret = Math.min(...frets);
    return minFret >= 8;
  });

  console.log(`  総候補数: ${pool.length}`);
  console.log(`  - ローコード（0-3F）: ${lowChords.length}件`);
  console.log(`  - ミドルコード（4-7F）: ${midChords.length}件`);
  console.log(`  - ハイコード（8F-）: ${highChords.length}件`);

  // ミドルコードのトップスコアを表示
  if (midChords.length > 0) {
    const top = midChords[0];
    const posStr = top.positions
      .sort((a, b) => a.stringIndex - b.stringIndex)
      .map(p => `${p.stringIndex + 1}弦-${p.fret}F`)
      .join(', ');
    console.log(`  [ミドルトップ] スコア${top.score}: ${posStr}`);
  } else {
    console.log(`  [ミドルトップ] なし`);
  }

  // ハイコードのトップスコアを表示
  if (highChords.length > 0) {
    const top = highChords[0];
    const posStr = top.positions
      .sort((a, b) => a.stringIndex - b.stringIndex)
      .map(p => `${p.stringIndex + 1}弦-${p.fret}F`)
      .join(', ');
    console.log(`  [ハイトップ] スコア${top.score}: ${posStr}`);
  } else {
    console.log(`  [ハイトップ] なし`);
  }

  // フレット範囲の分布を確認
  const fretDistribution = new Map<string, number>();
  pool.forEach(v => {
    const frets = v.positions.map(p => p.fret).filter(f => f > 0);
    if (frets.length === 0) return;
    const minFret = Math.min(...frets);
    const range = minFret <= 3 ? '0-3F' : minFret <= 7 ? '4-7F' : '8-12F';
    fretDistribution.set(range, (fretDistribution.get(range) || 0) + 1);
  });

  console.log(`  フレット分布:`, Object.fromEntries(fretDistribution));
});

console.log('\n=== 分析完了 ===');
