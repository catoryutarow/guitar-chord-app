/**
 * BuildChordTones: 度数ラベルからPitchSpellingとpitchClassを生成
 *
 * 絶対方針:
 * 1. ルートのメジャースケール（strict）を基準にする
 * 2. 度数操作は「該当度数の音名（letter+accidental）」を起点に行う
 * 3. pitch class起点で戻す処理は禁止（異名同音事故防止）
 * 4. bb7, #11等も必ず音名起点で処理する
 */

import {
  PitchSpelling,
  Letter,
  getPitchClass,
  parsePitchSpelling,
  nextLetter,
  adjustAccidental,
} from '../pitchSpelling';
import { ChordSpec } from './chordSpec';
import { buildChordDegrees } from './chordDegrees';

/**
 * コードトーン: 度数ラベル + 厳密な音名表記 + ピッチクラス
 */
export interface ChordTone {
  degreeLabel: string; // '1', 'b3', '7', 'b9', '#11', 'bb7', etc.
  spelling: PitchSpelling;
  pitchClass: number;
}

/**
 * ルートのメジャースケールを生成（拡張版: 9/11/13も含む）
 *
 * @param root - ルート音名
 * @returns メジャースケール（1-7 + 9, 11, 13）
 */
function generateExtendedMajorScale(root: PitchSpelling): Map<number, PitchSpelling> {
  const rootPitch = getPitchClass(root);

  // メジャースケールのインターバル（半音単位）
  // 1, 2, 3, 4, 5, 6, 7, (9=2), (11=4), (13=6)
  const intervals = [0, 2, 4, 5, 7, 9, 11];

  const scale = new Map<number, PitchSpelling>();
  let currentLetter = root.letter;

  for (let i = 0; i < 7; i++) {
    const degree = i + 1;
    const targetPitch = (rootPitch + intervals[i]) % 12;

    const spelling: PitchSpelling = {
      letter: currentLetter,
      accidental: 0,
    };

    const adjustedSpelling = adjustAccidental(spelling, targetPitch);
    scale.set(degree, adjustedSpelling);

    currentLetter = nextLetter(currentLetter);
  }

  // 9 = 2, 11 = 4, 13 = 6 のマッピング
  scale.set(9, scale.get(2)!);
  scale.set(11, scale.get(4)!);
  scale.set(13, scale.get(6)!);

  return scale;
}

/**
 * 度数ラベルから度数番号とaccidental変化量を解析
 *
 * @param degreeLabel - 度数ラベル（例: "1", "b3", "#11", "bb7"）
 * @returns { degreeNumber, accidentalChange }
 */
function parseDegreeLabel(degreeLabel: string): { degreeNumber: number; accidentalChange: number } {
  let accidentalChange = 0;
  let i = 0;

  // accidentalをパース
  while (i < degreeLabel.length) {
    const char = degreeLabel[i];
    if (char === 'b' || char === '♭') {
      accidentalChange--;
      i++;
    } else if (char === '#' || char === '♯') {
      accidentalChange++;
      i++;
    } else if (char === '𝄫') {
      accidentalChange -= 2;
      i++;
    } else if (char === '𝄪') {
      accidentalChange += 2;
      i++;
    } else {
      break;
    }
  }

  // 残りは度数番号
  const degreeNumber = parseInt(degreeLabel.slice(i), 10);

  return { degreeNumber, accidentalChange };
}

/**
 * 度数ラベルからChordToneを生成
 *
 * @param degreeLabel - 度数ラベル
 * @param majorScale - ルートのメジャースケール
 * @returns ChordTone
 */
function createChordTone(
  degreeLabel: string,
  majorScale: Map<number, PitchSpelling>
): ChordTone {
  const { degreeNumber, accidentalChange } = parseDegreeLabel(degreeLabel);

  // メジャースケールから基準音を取得
  const baseSpelling = majorScale.get(degreeNumber);
  if (!baseSpelling) {
    throw new Error(`Invalid degree number: ${degreeNumber}`);
  }

  // 基準音のピッチクラスから変化量を適用
  const basePitch = getPitchClass(baseSpelling);
  const newPitch = (basePitch + accidentalChange + 12 * 10) % 12; // 12*10は負数対応

  // 文字名を維持してaccidentalを調整
  const newSpelling = adjustAccidental(
    { letter: baseSpelling.letter, accidental: 0 },
    newPitch
  );

  return {
    degreeLabel,
    spelling: newSpelling,
    pitchClass: newPitch,
  };
}

/**
 * ChordSpecからコードトーンを生成
 *
 * @param spec - コード仕様
 * @returns ChordTone配列（strict音名）
 */
export function buildChordTones(spec: ChordSpec): ChordTone[] {
  // 1. ルートを解析
  const root = parsePitchSpelling(spec.root);

  // 2. ルートのメジャースケールを生成（1-7 + 9, 11, 13）
  const majorScale = generateExtendedMajorScale(root);

  // 3. ChordSpecから度数ラベルを生成
  const degreeLabels = buildChordDegrees(spec);

  // 4. 各度数ラベルからChordToneを生成
  const chordTones = degreeLabels.map(label =>
    createChordTone(label, majorScale)
  );

  return chordTones;
}
