/**
 * ボイシング生成テスト
 * 各弦数（3/4/5/6）でボイシングが生成されることを確認
 */

import { generateVoicingPool } from './guitarVoicing';
import { buildChordTones } from '../chords/buildChordTones';
import { ChordSpec } from '../chords/chordSpec';
import { getPitchClass, parsePitchSpelling } from '../pitchSpelling';

// 標準6弦ギターのチューニング（pitch class配列）
const STANDARD_TUNING_PC = [4, 9, 2, 7, 11, 4]; // E A D G B E

// テストケース
const testCases: ChordSpec[] = [
  { root: 'C', triad: 'major', seventh: 'none', tensions: [], omits: [] },
  { root: 'G', triad: 'major', seventh: 'none', tensions: [], omits: [] },
  { root: 'A', triad: 'minor', seventh: 'none', tensions: [], omits: [] },
  { root: 'D', triad: 'minor', seventh: 'm7', tensions: [], omits: [] },
  { root: 'E', triad: 'major', seventh: 'none', tensions: [], omits: [] },
  { root: 'F', triad: 'major', seventh: 'M7', tensions: [], omits: [] },
];

console.log('=== ボイシング生成テスト ===\n');

testCases.forEach((spec, index) => {
  console.log(`\n[Test ${index + 1}] ${spec.root}${spec.triad === 'minor' ? 'm' : ''}${spec.seventh === 'm7' ? '7' : ''}`);

  // コードトーン生成
  const chordTones = buildChordTones(spec);
  const rootSpelling = parsePitchSpelling(spec.root);
  const rootPC = getPitchClass(rootSpelling);
  const hasSus = spec.triad === 'sus2' || spec.triad === 'sus4';

  // ボイシングpool生成
  const pool = generateVoicingPool(
    chordTones,
    STANDARD_TUNING_PC,
    rootPC,
    hasSus,
    300,
    30
  );

  console.log(`  総候補数: ${pool.length}`);

  // 弦数別の内訳
  const by3Strings = pool.filter(v => v.positions.length === 3);
  const by4Strings = pool.filter(v => v.positions.length === 4);
  const by5Strings = pool.filter(v => v.positions.length === 5);
  const by6Strings = pool.filter(v => v.positions.length === 6);

  console.log(`  - 3弦: ${by3Strings.length}件`);
  console.log(`  - 4弦: ${by4Strings.length}件`);
  console.log(`  - 5弦: ${by5Strings.length}件`);
  console.log(`  - 6弦: ${by6Strings.length}件`);

  // 各弦数のトップスコアを表示
  if (by3Strings.length > 0) {
    const top = by3Strings[0];
    console.log(`  [3弦トップ] スコア: ${top.score}, ポジション: ${top.positions.map(p => `${p.stringIndex + 1}弦-${p.fret}F`).join(', ')}`);
  }

  if (by4Strings.length > 0) {
    const top = by4Strings[0];
    console.log(`  [4弦トップ] スコア: ${top.score}, ポジション: ${top.positions.map(p => `${p.stringIndex + 1}弦-${p.fret}F`).join(', ')}`);
  }

  if (by5Strings.length > 0) {
    const top = by5Strings[0];
    console.log(`  [5弦トップ] スコア: ${top.score}, ポジション: ${top.positions.map(p => `${p.stringIndex + 1}弦-${p.fret}F`).join(', ')}`);
  }

  if (by6Strings.length > 0) {
    const top = by6Strings[0];
    console.log(`  [6弦トップ] スコア: ${top.score}, ポジション: ${top.positions.map(p => `${p.stringIndex + 1}弦-${p.fret}F`).join(', ')}`);
  }
});

console.log('\n=== テスト完了 ===');
