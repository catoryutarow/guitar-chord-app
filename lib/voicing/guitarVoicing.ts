/**
 * GuitarVoicing: ギターボイシング生成（ランダムサンプリング戦略）
 *
 * MVP戦略:
 * 1. 連続した弦セット（4弦セット）を選ぶ
 * 2. 各弦でchordPitchClassesに一致するフレットを候補列挙（0-12）
 * 3. ランダムに組み合わせてvoicingを作る（300サンプル）
 * 4. スコアリングして上位N件（30件）をpoolとして保持
 * 5. ボタン押下ごとにpoolからランダム抽選
 */

import { ChordTone } from '../chords/buildChordTones';

/**
 * フレット位置
 */
export interface FretPos {
  stringIndex: number;   // 0 = lowest string (tuningStrings[0])
  fret: number;
  pitchClass: number;
  degreeLabel: string;   // 可能なら付与（同PCでも意味保持）
}

/**
 * ギターボイシング
 */
export interface GuitarVoicing {
  positions: FretPos[];
  midiNotes: number[];   // Tone.js再生用
  score: number;
  signature: string;     // 重複排除用 "0:3|1:2|2:0|3:0" 等
}

/**
 * チューニングからMIDIノート基準を取得
 * 標準6弦ギター: E2=40, A2=45, D3=50, G3=55, B3=59, E4=64
 */
const STANDARD_TUNING_MIDI = [40, 45, 50, 55, 59, 64]; // Low E to High E

/**
 * 弦のpitch classを計算
 */
function getStringPitchClass(stringIndex: number, tuningStrings: number[]): number {
  return tuningStrings[stringIndex];
}

/**
 * フレット位置からMIDIノートを計算
 */
function fretToMidi(stringIndex: number, fret: number): number {
  return STANDARD_TUNING_MIDI[stringIndex] + fret;
}

/**
 * ボイシングのsignatureを生成（重複排除用）
 */
function createSignature(positions: FretPos[]): string {
  return positions
    .map(p => `${p.stringIndex}:${p.fret}`)
    .sort()
    .join('|');
}

/**
 * セーハ判定: 同じフレット（開放除く）に2本以上の弦があればセーハあり
 */
function hasBarreChord(positions: FretPos[]): { hasBarre: boolean; barreFret: number | null } {
  const fretCounts = new Map<number, number>();

  positions.forEach(p => {
    if (p.fret > 0) {
      fretCounts.set(p.fret, (fretCounts.get(p.fret) || 0) + 1);
    }
  });

  for (const [fret, count] of fretCounts.entries()) {
    if (count >= 2) {
      return { hasBarre: true, barreFret: fret };
    }
  }

  return { hasBarre: false, barreFret: null };
}

/**
 * ボイシングをスコアリング（人間の指の制約を考慮）
 *
 * 基準:
 * - ルート音（1）を必ず含むこと（必須）
 * - 弦数別の押さえやすさ:
 *   - 3-4弦: 開放除く押弦が3フレット以内なら高スコア
 *   - 5-6弦（セーハあり）: 開放除く最小フレットから3フレット以内なら高スコア
 *   - 5-6弦（セーハなし）: 減点
 * - 開放弦: 控えめに加点（+2/弦）
 * - 最低音弦の音がroot pitch classなら加点
 * - chord tonesを最低3つ含むこと（必須）
 * - 3rd（3 or b3）を含む（sus triadの場合は不要）
 */
function scoreVoicing(
  positions: FretPos[],
  rootPitchClass: number,
  chordTones: ChordTone[],
  hasSus: boolean
): number {
  if (positions.length < 3) return 0;

  // ルート音を必ず含む（必須条件）
  const hasRoot = positions.some(p => p.pitchClass === rootPitchClass);
  if (!hasRoot) return 0;

  let score = 100;

  const stringCount = positions.length;
  const frettedPositions = positions.filter(p => p.fret > 0);
  const openCount = positions.filter(p => p.fret === 0).length;
  const { hasBarre, barreFret } = hasBarreChord(positions);

  // 押さえやすさスコア（弦数別）
  if (frettedPositions.length > 0) {
    const frets = frettedPositions.map(p => p.fret);
    const minFret = Math.min(...frets);
    const maxFret = Math.max(...frets);
    const span = maxFret - minFret;

    if (stringCount <= 4) {
      // 3-4弦: セーハなし前提、3フレット以内なら押さえやすい
      if (span <= 3) score += 50;
      else if (span <= 4) score += 30;
      else if (span <= 5) score += 10;
      else score -= (span - 5) * 10;

      // 3弦ハイコードでコンパクトなボイシング（3フレット以内に収まる）に追加ボーナス
      if (stringCount === 3 && span <= 3 && minFret >= 4) {
        score += 25; // 3弦ハイコード・コンパクトボーナス
      }
    } else {
      // 5-6弦
      if (hasBarre) {
        // セーハあり: 最小フレット（セーハ位置）から3フレット以内なら押さえやすい
        if (span <= 3) score += 50;
        else if (span <= 4) score += 30;
        else score -= (span - 4) * 10;
      } else {
        // セーハなし: 5-6弦で開放なしは押さえにくい
        if (openCount === 0) {
          score -= 20;
        }
        // スパンで評価
        if (span <= 3) score += 30;
        else if (span <= 4) score += 10;
        else score -= (span - 4) * 10;
      }
    }
  }

  // 開放弦: 控えめに加点
  score += openCount * 2;

  // ローコード判定（開放除く押弦が全て3フレット以内）
  const isLowChord = frettedPositions.length > 0 &&
    frettedPositions.every(p => p.fret <= 3);
  if (isLowChord) {
    score += 40; // ローコードボーナス
  }

  // 最低音の度数チェック
  const lowestString = positions.reduce((min, p) =>
    p.stringIndex < min.stringIndex ? p : min
  );

  const lowestDegree = lowestString.degreeLabel;
  const isLowBassPosition = lowestString.stringIndex <= 1 && lowestString.fret <= 4;

  // 【厳格な低音域制約】5-6弦の0-4Fでは、ルート音のみ許可
  if (isLowBassPosition && lowestString.pitchClass !== rootPitchClass) {
    return 0; // ルート以外は完全除外
  }

  // 最低音がルートなら加点
  if (lowestString.pitchClass === rootPitchClass) {
    score += 20;
  }

  // 最低音が7度の場合は除外（不安定な響き）
  if (lowestDegree === '7' || lowestDegree === 'b7' || lowestDegree === 'bb7') {
    return 0; // 7度が最低音のボイシングは除外
  }

  // 最低音が3度の場合、低音域以外でも軽く減点（不明瞭な響き）
  if ((lowestDegree === '3' || lowestDegree === 'b3') && lowestString.stringIndex <= 1) {
    score -= 10;
  }

  // chord tonesを含む数
  const uniquePCs = new Set(positions.map(p => p.pitchClass));
  const chordPCs = new Set(chordTones.map(t => t.pitchClass));
  const matchCount = [...uniquePCs].filter(pc => chordPCs.has(pc)).length;

  if (matchCount < 3) return 0; // 最低3つ必要

  score += matchCount * 10;

  // 3rdを含む（susでない場合）
  if (!hasSus) {
    const hasThird = positions.some(p =>
      chordTones.some(t =>
        t.pitchClass === p.pitchClass &&
        (t.degreeLabel === '3' || t.degreeLabel === 'b3')
      )
    );
    if (hasThird) score += 15;
  }

  return score;
}

/**
 * ギターボイシングのpoolを生成（ローコード優遇版）
 *
 * @param chordTones - コードトーン配列
 * @param tuningStrings - チューニング（pitch class配列）
 * @param rootPitchClass - ルートのpitch class
 * @param hasSus - susコードかどうか
 * @param sampleCount - サンプル数（デフォルト300）
 * @param poolSize - pool サイズ（デフォルト30）
 * @returns GuitarVoicing配列
 */
export function generateVoicingPool(
  chordTones: ChordTone[],
  tuningStrings: number[],
  rootPitchClass: number,
  hasSus: boolean,
  sampleCount = 300,
  poolSize = 30
): GuitarVoicing[] {
  const chordPCs = new Set(chordTones.map(t => t.pitchClass));
  const fretRange = 12; // 0-12フレット
  const lowFretRange = 3; // ローコード範囲（0-3フレット）
  const stringCount = tuningStrings.length;

  // 連続した3/4/5/6弦セット
  const stringWindows: number[][] = [];

  // 3弦セット
  for (let i = 0; i <= stringCount - 3; i++) {
    stringWindows.push([i, i + 1, i + 2]);
  }

  // 4弦セット
  for (let i = 0; i <= stringCount - 4; i++) {
    stringWindows.push([i, i + 1, i + 2, i + 3]);
  }

  // 5弦セット
  if (stringCount >= 5) {
    for (let i = 0; i <= stringCount - 5; i++) {
      stringWindows.push([i, i + 1, i + 2, i + 3, i + 4]);
    }
  }

  // 6弦セット
  if (stringCount >= 6) {
    for (let i = 0; i <= stringCount - 6; i++) {
      stringWindows.push([i, i + 1, i + 2, i + 3, i + 4, i + 5]);
    }
  }

  const voicings: GuitarVoicing[] = [];
  const signatures = new Set<string>();

  // ポジション別サンプリング比率（ローコード、ミドル、ハイコード）
  const lowChordSamples = Math.floor(sampleCount * 0.4);    // 40% ローコード（0-3F）
  const midChordSamples = Math.floor(sampleCount * 0.3);    // 30% ミドルコード（4-7F）
  const highChordSamples = Math.floor(sampleCount * 0.3);   // 30% ハイコード（8-12F）

  // 1. ローコード専用サンプリング（0-3フレット範囲）
  for (let sample = 0; sample < lowChordSamples; sample++) {
    const stringWindow = stringWindows[Math.floor(Math.random() * stringWindows.length)];
    const positions: FretPos[] = [];

    for (const stringIndex of stringWindow) {
      const stringPC = getStringPitchClass(stringIndex, tuningStrings);

      // ローコード範囲（0-3フレット）でchordPCsに一致するフレットを列挙
      const candidates: number[] = [];
      for (let fret = 0; fret <= lowFretRange; fret++) {
        const pc = (stringPC + fret) % 12;
        if (chordPCs.has(pc)) {
          candidates.push(fret);
        }
      }

      if (candidates.length === 0) continue;

      const fret = candidates[Math.floor(Math.random() * candidates.length)];
      const pc = (stringPC + fret) % 12;

      const tone = chordTones.find(t => t.pitchClass === pc);
      const degreeLabel = tone ? tone.degreeLabel : '?';

      positions.push({
        stringIndex,
        fret,
        pitchClass: pc,
        degreeLabel,
      });
    }

    if (positions.length < 3) continue;

    const signature = createSignature(positions);
    if (signatures.has(signature)) continue;
    signatures.add(signature);

    const score = scoreVoicing(positions, rootPitchClass, chordTones, hasSus);
    if (score < 200) continue;

    const sortedPositions = [...positions].sort((a, b) => {
      const midiA = fretToMidi(a.stringIndex, a.fret);
      const midiB = fretToMidi(b.stringIndex, b.fret);
      return midiA - midiB;
    });
    const midiNotes = sortedPositions.map(p => fretToMidi(p.stringIndex, p.fret));

    voicings.push({
      positions,
      midiNotes,
      score,
      signature,
    });
  }

  // 2. ミドルコード専用サンプリング（セーハ位置4-7フレット）
  for (let sample = 0; sample < midChordSamples; sample++) {
    const stringWindow = stringWindows[Math.floor(Math.random() * stringWindows.length)];
    const positions: FretPos[] = [];

    // セーハ位置をランダムに選択（4-7フレット）
    const barrePosition = 4 + Math.floor(Math.random() * 4);

    for (const stringIndex of stringWindow) {
      const stringPC = getStringPitchClass(stringIndex, tuningStrings);

      // セーハ位置を基準に±3フレット範囲でchordPCsに一致するフレットを列挙
      const candidates: number[] = [];
      for (let fret = barrePosition; fret <= Math.min(barrePosition + 3, fretRange); fret++) {
        const pc = (stringPC + fret) % 12;
        if (chordPCs.has(pc)) {
          candidates.push(fret);
        }
      }

      if (candidates.length === 0) continue;

      const fret = candidates[Math.floor(Math.random() * candidates.length)];
      const pc = (stringPC + fret) % 12;

      const tone = chordTones.find(t => t.pitchClass === pc);
      const degreeLabel = tone ? tone.degreeLabel : '?';

      positions.push({
        stringIndex,
        fret,
        pitchClass: pc,
        degreeLabel,
      });
    }

    if (positions.length < 3) continue;

    const signature = createSignature(positions);
    if (signatures.has(signature)) continue;
    signatures.add(signature);

    const score = scoreVoicing(positions, rootPitchClass, chordTones, hasSus);
    if (score < 200) continue;

    const sortedPositions = [...positions].sort((a, b) => {
      const midiA = fretToMidi(a.stringIndex, a.fret);
      const midiB = fretToMidi(b.stringIndex, b.fret);
      return midiA - midiB;
    });
    const midiNotes = sortedPositions.map(p => fretToMidi(p.stringIndex, p.fret));

    voicings.push({
      positions,
      midiNotes,
      score,
      signature,
    });
  }

  // 3. ハイコード専用サンプリング（セーハ位置8-12フレット）
  for (let sample = 0; sample < highChordSamples; sample++) {
    const stringWindow = stringWindows[Math.floor(Math.random() * stringWindows.length)];
    const positions: FretPos[] = [];

    // セーハ位置をランダムに選択（8-12フレット）
    const barrePosition = 8 + Math.floor(Math.random() * 5);

    for (const stringIndex of stringWindow) {
      const stringPC = getStringPitchClass(stringIndex, tuningStrings);

      // セーハ位置を基準に±3フレット範囲でchordPCsに一致するフレットを列挙
      const candidates: number[] = [];
      for (let fret = barrePosition; fret <= Math.min(barrePosition + 3, fretRange); fret++) {
        const pc = (stringPC + fret) % 12;
        if (chordPCs.has(pc)) {
          candidates.push(fret);
        }
      }

      if (candidates.length === 0) continue;

      const fret = candidates[Math.floor(Math.random() * candidates.length)];
      const pc = (stringPC + fret) % 12;

      // degreeLabel を付与
      const tone = chordTones.find(t => t.pitchClass === pc);
      const degreeLabel = tone ? tone.degreeLabel : '?';

      positions.push({
        stringIndex,
        fret,
        pitchClass: pc,
        degreeLabel,
      });
    }

    if (positions.length < 3) continue;

    // signature生成（重複排除）
    const signature = createSignature(positions);
    if (signatures.has(signature)) continue;
    signatures.add(signature);

    // スコアリング
    const score = scoreVoicing(positions, rootPitchClass, chordTones, hasSus);

    // 200点未満は弾けないので除外
    if (score < 200) continue;

    // MIDIノート生成（低音から高音の順にソート）
    const sortedPositions = [...positions].sort((a, b) => {
      const midiA = fretToMidi(a.stringIndex, a.fret);
      const midiB = fretToMidi(b.stringIndex, b.fret);
      return midiA - midiB;
    });
    const midiNotes = sortedPositions.map(p => fretToMidi(p.stringIndex, p.fret));

    voicings.push({
      positions,
      midiNotes,
      score,
      signature,
    });
  }

  // スコア順でソートして上位N件を返す
  voicings.sort((a, b) => b.score - a.score);
  return voicings.slice(0, poolSize);
}

/**
 * poolからランダムにvoicingを選ぶ（直前と同じは避ける）
 *
 * @param pool - ボイシングpool
 * @param lastSignature - 直前のsignature（避ける）
 * @returns GuitarVoicing | null
 */
export function pickRandomVoicing(
  pool: GuitarVoicing[],
  lastSignature: string | null
): GuitarVoicing | null {
  if (pool.length === 0) return null;

  // 直前と違うものを優先
  const candidates = lastSignature
    ? pool.filter(v => v.signature !== lastSignature)
    : pool;

  const target = candidates.length > 0 ? candidates : pool;
  return target[Math.floor(Math.random() * target.length)];
}
