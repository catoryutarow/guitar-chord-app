/**
 * ボイシング評価データ型定義
 */

import { ChordSpec } from '../chords/chordSpec';
import { FretPos, GuitarVoicing } from './guitarVoicing';

/**
 * ボイシング評価
 */
export interface VoicingEvaluation {
  signature: string;                    // ボイシング識別子
  chordSpec: ChordSpec;                 // コード情報
  positions: FretPos[];                 // フレット位置
  midiNotes: number[];                  // MIDIノート
  score: number;                        // 自動スコア
  evaluation: 'ok' | 'ng' | null;       // 人間の評価
  evaluatedAt?: string;                 // 評価日時
  comment?: string;                     // コメント（任意）
}

/**
 * 評価データセット
 */
export interface EvaluationDataset {
  version: string;                      // データバージョン
  createdAt: string;                    // 作成日時
  updatedAt: string;                    // 更新日時
  evaluations: VoicingEvaluation[];     // 評価リスト
}

/**
 * GuitarVoicingからVoicingEvaluationを生成
 */
export function createVoicingEvaluation(
  voicing: GuitarVoicing,
  chordSpec: ChordSpec
): VoicingEvaluation {
  return {
    signature: voicing.signature,
    chordSpec,
    positions: voicing.positions,
    midiNotes: voicing.midiNotes,
    score: voicing.score,
    evaluation: null,
  };
}

/**
 * 評価データセットを初期化
 */
export function createEmptyDataset(): EvaluationDataset {
  const now = new Date().toISOString();
  return {
    version: '1.0.0',
    createdAt: now,
    updatedAt: now,
    evaluations: [],
  };
}

/**
 * コード名を生成（表示用）
 */
export function getChordName(spec: ChordSpec): string {
  let name = spec.root;

  if (spec.triad === 'minor') name += 'm';
  else if (spec.triad === 'diminished') name += 'dim';
  else if (spec.triad === 'augmented') name += 'aug';
  else if (spec.triad === 'sus2') name += 'sus2';
  else if (spec.triad === 'sus4') name += 'sus4';

  if (spec.seventh === 'M7') name += 'M7';
  else if (spec.seventh === 'm7') name += '7';
  else if (spec.seventh === 'dim7') name += 'dim7';

  if (spec.tensions.length > 0) {
    name += `(${spec.tensions.join(',')})`;
  }

  if (spec.omits.length > 0) {
    name += ` [${spec.omits.join(',')}]`;
  }

  return name;
}
