/**
 * ローコードが正しく生成されているか詳細確認
 */

import { generateVoicingPool } from './guitarVoicing';
import { buildChordTones } from '../chords/buildChordTones';
import { ChordSpec } from '../chords/chordSpec';
import { getPitchClass, parsePitchSpelling } from '../pitchSpelling';

const STANDARD_TUNING_PC = [4, 9, 2, 7, 11, 4]; // E A D G B E

const testCases: { name: string; spec: ChordSpec; expected: string }[] = [
  {
    name: 'Cメジャー（5弦ルート）',
    spec: { root: 'C', triad: 'major', seventh: 'none', tensions: [], omits: [] },
    expected: '6弦-3F, 5弦-3F, 4弦-2F, 3弦-0F, 2弦-1F, 1弦-0F または類似',
  },
  {
    name: 'Gメジャー（6弦ルート）',
    spec: { root: 'G', triad: 'major', seventh: 'none', tensions: [], omits: [] },
    expected: '6弦-3F, 5弦-2F, 4弦-0F, 3弦-0F, 2弦-0F, 1弦-3F または類似',
  },
  {
    name: 'Amマイナー（5弦ルート）',
    spec: { root: 'A', triad: 'minor', seventh: 'none', tensions: [], omits: [] },
    expected: '5弦-0F, 4弦-2F, 3弦-2F, 2弦-1F, 1弦-0F または類似',
  },
  {
    name: 'Eメジャー（6弦ルート）',
    spec: { root: 'E', triad: 'major', seventh: 'none', tensions: [], omits: [] },
    expected: '6弦-0F, 5弦-2F, 4弦-2F, 3弦-1F, 2弦-0F, 1弦-0F',
  },
  {
    name: 'Dメジャー（4弦ルート）',
    spec: { root: 'D', triad: 'major', seventh: 'none', tensions: [], omits: [] },
    expected: '4弦-0F, 3弦-2F, 2弦-3F, 1弦-2F',
  },
];

console.log('=== ローコード詳細確認 ===\n');

testCases.forEach(({ name, spec, expected }) => {
  console.log(`\n【${name}】`);
  console.log(`期待: ${expected}`);

  const chordTones = buildChordTones(spec);
  const rootSpelling = parsePitchSpelling(spec.root);
  const rootPC = getPitchClass(rootSpelling);
  const hasSus = spec.triad === 'sus2' || spec.triad === 'sus4';

  const pool = generateVoicingPool(chordTones, STANDARD_TUNING_PC, rootPC, hasSus, 300, 50);

  // ローコードのみフィルタ（全て3フレット以内）
  const lowChords = pool.filter(v =>
    v.positions.every(p => p.fret <= 3)
  );

  console.log(`\nローコード候補数: ${lowChords.length}件`);

  // トップ3を表示
  lowChords.slice(0, 3).forEach((v, i) => {
    const posStr = v.positions
      .sort((a, b) => b.stringIndex - a.stringIndex) // 6弦から1弦の順
      .map(p => `${p.stringIndex + 1}弦-${p.fret}F`)
      .join(', ');
    console.log(`  [${i + 1}] スコア${v.score}: ${posStr}`);
  });
});

console.log('\n=== 確認完了 ===');
