/**
 * Audio: Tone.jsを使った音声再生
 *
 * 機能:
 * - MIDIノート配列を受け取って複音（コード）を再生
 * - アルペジオ再生
 * - PolySynthで実装（ギターライクな音色）
 */

import * as Tone from 'tone';

// PolySynthをグローバルに1つだけ持つ
let synth: Tone.PolySynth | null = null;

/**
 * Synthを初期化（初回のみ）
 * ギターライクな音色にチューニング
 */
function initSynth() {
  if (!synth) {
    synth = new Tone.PolySynth(Tone.Synth, {
      oscillator: {
        type: 'triangle',
      },
      envelope: {
        attack: 0.008,      // ギターのアタック感
        decay: 0.2,         // 少し長めのディケイ
        sustain: 0.15,      // サステインは控えめ
        release: 1.5,       // ギターらしい余韻
      },
    }).toDestination();
    synth.volume.value = -12; // 音量を少し下げる
  }
}

/**
 * MIDIノート配列を再生（コード）
 *
 * @param midiNotes - MIDIノート番号配列（例: [40, 45, 50, 55]）
 * @param duration - 音の長さ（Tone.js表記、例: "2n" = 2分音符）
 */
export async function playMidiChord(
  midiNotes: number[],
  duration: Tone.Unit.Time = '2n'
): Promise<void> {
  // Tone.jsを開始（ユーザーインタラクション後に必要）
  await Tone.start();

  // Synthを初期化
  initSynth();

  if (!synth) {
    console.error('Synth initialization failed');
    return;
  }

  // MIDIノートを周波数に変換
  const now = Tone.now();
  const freqs = midiNotes.map(n => Tone.Frequency(n, 'midi').toFrequency());

  // 再生
  synth.triggerAttackRelease(freqs, duration, now);
}

/**
 * MIDIノート配列をアルペジオで再生（ボイシング用）
 * 下から順に少しずつタイミングをずらして再生
 *
 * @param midiNotes - MIDIノート番号配列（低音から高音の順）
 * @param duration - 各音の長さ
 */
export async function playMidiArpeggio(
  midiNotes: number[],
  duration: Tone.Unit.Time = '1n'
): Promise<void> {
  // Tone.jsを開始
  await Tone.start();

  // Synthを初期化
  initSynth();

  if (!synth) {
    console.error('Synth initialization failed');
    return;
  }

  const now = Tone.now();
  const delayBetweenNotes = 0.08; // 各音の間隔（秒）

  // 低音から順に再生
  midiNotes.forEach((midi, index) => {
    const freq = Tone.Frequency(midi, 'midi').toFrequency();
    const time = now + index * delayBetweenNotes;
    synth!.triggerAttackRelease(freq, duration, time);
  });
}

/**
 * コード構成音を基本的な並び（低音から高音）で再生
 * ボイシングではなく、コードトーンそのものを順に鳴らす
 *
 * @param chordTonePitchClasses - コードトーンのpitch class配列
 */
export async function playBasicChordTones(
  chordTonePitchClasses: number[]
): Promise<void> {
  // Tone.jsを開始
  await Tone.start();

  // Synthを初期化
  initSynth();

  if (!synth) {
    console.error('Synth initialization failed');
    return;
  }

  // pitch classをMIDIノートに変換（オクターブ4あたりに配置）
  const baseMidi = 60; // C4
  const sortedPCs = [...chordTonePitchClasses].sort((a, b) => a - b);

  const midiNotes: number[] = [];
  let currentMidi = baseMidi;

  sortedPCs.forEach((pc, index) => {
    if (index === 0) {
      // 最初の音はbaseから
      currentMidi = baseMidi + pc;
    } else {
      // 前の音より上になるように調整
      const targetPC = pc;
      const prevPC = sortedPCs[index - 1];

      if (targetPC > prevPC) {
        currentMidi = Math.floor(currentMidi / 12) * 12 + targetPC;
      } else {
        currentMidi = (Math.floor(currentMidi / 12) + 1) * 12 + targetPC;
      }
    }
    midiNotes.push(currentMidi);
  });

  const now = Tone.now();
  const delayBetweenNotes = 0.15; // 基本の響き確認は少しゆっくり

  // 低音から順に再生
  midiNotes.forEach((midi, index) => {
    const freq = Tone.Frequency(midi, 'midi').toFrequency();
    const time = now + index * delayBetweenNotes;
    synth!.triggerAttackRelease(freq, '1n', time);
  });
}

/**
 * Synthをクリーンアップ（必要に応じて）
 */
export function disposeSynth(): void {
  if (synth) {
    synth.dispose();
    synth = null;
  }
}
