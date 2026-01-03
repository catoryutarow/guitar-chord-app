/**
 * テンション入りコードでのボイシング生成確認
 */

import { generateVoicingPool } from './guitarVoicing';
import { buildChordTones } from '../chords/buildChordTones';
import { ChordSpec } from '../chords/chordSpec';
import { getPitchClass, parsePitchSpelling } from '../pitchSpelling';

const STANDARD_TUNING_PC = [4, 9, 2, 7, 11, 4]; // E A D G B E

const testCases: ChordSpec[] = [
  // テンションなし
  { root: 'C', triad: 'major', seventh: 'M7', tensions: [], omits: [] },
  // テンションあり
  { root: 'C', triad: 'major', seventh: 'M7', tensions: ['9'], omits: [] },
  { root: 'D', triad: 'minor', seventh: 'm7', tensions: ['9', '11'], omits: [] },
];

console.log('=== テンション入りコードの分析 ===\n');

testCases.forEach((spec) => {
  const name = `${spec.root}${spec.triad === 'minor' ? 'm' : ''}${spec.seventh === 'M7' ? 'M7' : spec.seventh === 'm7' ? '7' : ''}${spec.tensions.length > 0 ? `(${spec.tensions.join(',')})` : ''}`;
  console.log(`\n[${name}]`);

  const chordTones = buildChordTones(spec);
  const rootSpelling = parsePitchSpelling(spec.root);
  const rootPC = getPitchClass(rootSpelling);
  const hasSus = spec.triad === 'sus2' || spec.triad === 'sus4';

  const pool = generateVoicingPool(chordTones, STANDARD_TUNING_PC, rootPC, hasSus, 300, 50);

  console.log(`  コード構成音: ${chordTones.length}音`);
  console.log(`  総候補数: ${pool.length}`);

  // ローコード（全て3フレット以内）
  const lowChords = pool.filter(v =>
    v.positions.every(p => p.fret <= 3)
  );

  console.log(`  - ローコード（0-3F）: ${lowChords.length}件`);

  // トップ5を表示
  console.log(`\n  トップ5ボイシング:`);
  pool.slice(0, 5).forEach((v, i) => {
    const lowest = v.positions.reduce((min, p) => p.stringIndex < min.stringIndex ? p : min);
    const posStr = v.positions
      .sort((a, b) => a.stringIndex - b.stringIndex)
      .map(p => `${p.stringIndex + 1}弦-${p.fret}F(${p.degreeLabel})`)
      .join(', ');

    const isLowChord = v.positions.every(p => p.fret <= 3);
    const label = isLowChord ? '[ローコード]' : '[ハイ/ミドル]';

    console.log(`    [${i + 1}] ${label} スコア${v.score}, 最低音=${lowest.degreeLabel}`);
    console.log(`        ${posStr}`);
  });

  // 5-6弦の0-4Fで最低音がルート以外
  const lowBassNonRoot = pool.filter(v => {
    const lowest = v.positions.reduce((min, p) => p.stringIndex < min.stringIndex ? p : min);
    return lowest.stringIndex <= 1 &&
           lowest.fret <= 4 &&
           lowest.pitchClass !== rootPC;
  });

  console.log(`\n  - 5-6弦の0-4Fで最低音がルート以外: ${lowBassNonRoot.length}件`);
  if (lowBassNonRoot.length > 0) {
    const example = lowBassNonRoot[0];
    const lowest = example.positions.reduce((min, p) => p.stringIndex < min.stringIndex ? p : min);
    console.log(`    例: ${lowest.stringIndex + 1}弦-${lowest.fret}F(${lowest.degreeLabel}) が最低音, スコア${example.score}`);
  }
});

console.log('\n=== 分析完了 ===');
