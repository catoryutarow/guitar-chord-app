/**
 * 評価データに基づく改善内容の確認テスト
 */

import { generateVoicingPool } from './guitarVoicing';
import { buildChordTones } from '../chords/buildChordTones';
import { ChordSpec } from '../chords/chordSpec';
import { getPitchClass, parsePitchSpelling } from '../pitchSpelling';

const STANDARD_TUNING_PC = [4, 9, 2, 7, 11, 4]; // E A D G B E

const testCases: ChordSpec[] = [
  { root: 'C', triad: 'major', seventh: 'M7', tensions: [], omits: [] },
  { root: 'G', triad: 'major', seventh: 'none', tensions: [], omits: [] },
  { root: 'D', triad: 'minor', seventh: 'm7', tensions: [], omits: [] },
  { root: 'A', triad: 'minor', seventh: 'none', tensions: [], omits: [] },
];

console.log('=== 改善内容の確認テスト ===\n');

testCases.forEach((spec, index) => {
  const name = `${spec.root}${spec.triad === 'minor' ? 'm' : ''}${spec.seventh === 'M7' ? 'M7' : spec.seventh === 'm7' ? '7' : ''}`;
  console.log(`\n[Test ${index + 1}] ${name}`);

  const chordTones = buildChordTones(spec);
  const rootSpelling = parsePitchSpelling(spec.root);
  const rootPC = getPitchClass(rootSpelling);
  const hasSus = spec.triad === 'sus2' || spec.triad === 'sus4';

  const pool = generateVoicingPool(chordTones, STANDARD_TUNING_PC, rootPC, hasSus, 300, 50);

  console.log(`  総候補数: ${pool.length}`);

  // 1. 3弦ハイコード（4F以上、3フレット以内）
  const compact3StringHigh = pool.filter(v => {
    if (v.positions.length !== 3) return false;
    const frets = v.positions.map(p => p.fret).filter(f => f > 0);
    if (frets.length === 0) return false;
    const minFret = Math.min(...frets);
    const maxFret = Math.max(...frets);
    return minFret >= 4 && (maxFret - minFret) <= 3;
  });

  console.log(`  - 3弦ハイコード（コンパクト）: ${compact3StringHigh.length}件`);
  if (compact3StringHigh.length > 0) {
    const top = compact3StringHigh[0];
    const posStr = top.positions
      .sort((a, b) => a.stringIndex - b.stringIndex)
      .map(p => `${p.stringIndex + 1}弦-${p.fret}F(${p.degreeLabel})`)
      .join(', ');
    console.log(`    トップ: スコア${top.score} - ${posStr}`);
  }

  // 2. 7度が最低音のボイシングが除外されているか確認
  const with7thBass = pool.filter(v => {
    const lowest = v.positions.reduce((min, p) => p.stringIndex < min.stringIndex ? p : min);
    const deg = lowest.degreeLabel;
    return deg === '7' || deg === 'b7' || deg === 'bb7';
  });

  console.log(`  - 7度が最低音: ${with7thBass.length}件（0件が期待値）`);

  // 3. 3度が低音域で最低音のボイシング
  const with3rdLowBass = pool.filter(v => {
    const lowest = v.positions.reduce((min, p) => p.stringIndex < min.stringIndex ? p : min);
    const deg = lowest.degreeLabel;
    return (deg === '3' || deg === 'b3') && lowest.stringIndex <= 1 && lowest.fret <= 4;
  });

  console.log(`  - 3度が低音域で最低音: ${with3rdLowBass.length}件（減少が期待値）`);
  if (with3rdLowBass.length > 0) {
    const top = with3rdLowBass[0];
    console.log(`    例: スコア${top.score}（減点されている）`);
  }

  // 4. ルートが最低音のボイシング（良好）
  const withRootBass = pool.filter(v => {
    const lowest = v.positions.reduce((min, p) => p.stringIndex < min.stringIndex ? p : min);
    return lowest.pitchClass === rootPC;
  });

  console.log(`  - ルートが最低音: ${withRootBass.length}件（推奨）`);

  // 5. トップ3ボイシングの最低音度数を表示
  console.log(`\n  トップ3ボイシングの最低音度数:`);
  pool.slice(0, 3).forEach((v, i) => {
    const lowest = v.positions.reduce((min, p) => p.stringIndex < min.stringIndex ? p : min);
    const posStr = v.positions
      .sort((a, b) => a.stringIndex - b.stringIndex)
      .map(p => `${p.stringIndex + 1}弦-${p.fret}F`)
      .join(', ');
    console.log(`    [${i + 1}] スコア${v.score}, 最低音=${lowest.degreeLabel}: ${posStr}`);
  });
});

console.log('\n=== テスト完了 ===');
