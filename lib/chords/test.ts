/**
 * テスト: E♭m7, D♭Maj7, F#dim7
 */

import { ChordSpec } from './chordSpec';
import { buildChordTones } from './buildChordTones';
import { formatPitchSpelling } from '../pitchSpelling';

// テストケース1: E♭m7
const ebm7: ChordSpec = {
  root: 'Eb',
  triad: 'minor',
  seventh: 'm7',
  tensions: [],
  omits: [],
};

console.log('=== E♭m7 ===');
const ebm7Tones = buildChordTones(ebm7);
ebm7Tones.forEach(tone => {
  console.log(`${tone.degreeLabel}: ${formatPitchSpelling(tone.spelling)} (PC: ${tone.pitchClass})`);
});

// テストケース2: D♭Maj7
const dbMaj7: ChordSpec = {
  root: 'Db',
  triad: 'major',
  seventh: 'M7',
  tensions: [],
  omits: [],
};

console.log('\n=== D♭Maj7 ===');
const dbMaj7Tones = buildChordTones(dbMaj7);
dbMaj7Tones.forEach(tone => {
  console.log(`${tone.degreeLabel}: ${formatPitchSpelling(tone.spelling)} (PC: ${tone.pitchClass})`);
});

// テストケース3: F#dim7
const fsharpDim7: ChordSpec = {
  root: 'F#',
  triad: 'diminished',
  seventh: 'dim7',
  tensions: [],
  omits: [],
};

console.log('\n=== F#dim7 ===');
const fsharpDim7Tones = buildChordTones(fsharpDim7);
fsharpDim7Tones.forEach(tone => {
  console.log(`${tone.degreeLabel}: ${formatPitchSpelling(tone.spelling)} (PC: ${tone.pitchClass})`);
});

// 検証: F#dim7 の bb7 が Eb になっているか確認
const bb7Tone = fsharpDim7Tones.find(t => t.degreeLabel === 'bb7');
if (bb7Tone) {
  const bb7String = formatPitchSpelling(bb7Tone.spelling);
  console.log(`\n✓ F#dim7 の bb7 は ${bb7String} です（期待: E♭）`);
  if (bb7String === 'E♭') {
    console.log('✅ 正しく処理されています！');
  } else {
    console.log('❌ エラー: bb7 が正しく処理されていません');
  }
}
