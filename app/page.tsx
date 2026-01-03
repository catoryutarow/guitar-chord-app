'use client';

import { useState, useMemo } from 'react';
import ChordSelector from '@/components/ChordSelector';
import ChordFretboard from '@/components/ChordFretboard';
import { ChordSpec } from '@/lib/chords/chordSpec';
import { buildChordTones } from '@/lib/chords/buildChordTones';
import { generateVoicingPool, pickRandomVoicing, GuitarVoicing } from '@/lib/voicing/guitarVoicing';
import { playMidiArpeggio, playBasicChordTones } from '@/lib/audio';
import { getPitchClass, parsePitchSpelling } from '@/lib/pitchSpelling';

// 標準6弦ギターのチューニング（pitch class配列）
const STANDARD_TUNING_PC = [4, 9, 2, 7, 11, 4]; // E A D G B E

export default function Home() {
  const [chordSpec, setChordSpec] = useState<ChordSpec>({
    root: 'C',
    triad: 'major',
    seventh: 'none',
    tensions: [],
    omits: [],
  });

  const [currentVoicing, setCurrentVoicing] = useState<GuitarVoicing | null>(null);
  const [lastSignature, setLastSignature] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  // コードトーンを生成
  const chordTones = useMemo(() => {
    try {
      return buildChordTones(chordSpec);
    } catch (error) {
      console.error('Error building chord tones:', error);
      return [];
    }
  }, [chordSpec]);

  // ボイシングpoolを生成
  const voicingPool = useMemo(() => {
    if (chordTones.length === 0) return [];

    try {
      // ルートのpitch classを正しく取得
      const rootSpelling = parsePitchSpelling(chordSpec.root);
      const rootPC = getPitchClass(rootSpelling);
      const hasSus = chordSpec.triad === 'sus2' || chordSpec.triad === 'sus4';

      return generateVoicingPool(
        chordTones,
        STANDARD_TUNING_PC,
        rootPC,
        hasSus,
        300,
        30
      );
    } catch (error) {
      console.error('Error generating voicing pool:', error);
      return [];
    }
  }, [chordTones, chordSpec]);

  // 基本の響き確認ボタン
  const handlePlayBasicTones = async () => {
    if (chordTones.length === 0) return;

    setIsPlaying(true);

    try {
      const pitchClasses = chordTones.map(t => t.pitchClass);
      await playBasicChordTones(pitchClasses);
    } catch (error) {
      console.error('Error playing basic tones:', error);
      alert('音の再生に失敗しました。');
    } finally {
      setIsPlaying(false);
    }
  };

  // 響きを確認ボタン（ボイシング・アルペジオ）
  const handlePlayVoicing = async () => {
    if (voicingPool.length === 0) {
      alert('このコードのボイシングが見つかりませんでした。別のコードを試してください。');
      return;
    }

    setIsPlaying(true);

    try {
      // ランダムにボイシングを選ぶ
      const voicing = pickRandomVoicing(voicingPool, lastSignature);

      if (voicing) {
        setCurrentVoicing(voicing);
        setLastSignature(voicing.signature);

        // アルペジオで再生
        await playMidiArpeggio(voicing.midiNotes, '1n');
      }
    } catch (error) {
      console.error('Error playing voicing:', error);
      alert('音の再生に失敗しました。');
    } finally {
      setIsPlaying(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <main className="container mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            ギターコード・ボイシング・ビジュアライザー
          </h1>
          <p className="text-gray-600">
            コードを選んで、ランダムなボイシングの響きを確認しよう
          </p>
        </div>

        {/* コード選択 */}
        <div className="mb-8">
          <ChordSelector chordSpec={chordSpec} onChange={setChordSpec} />
        </div>

        {/* コードトーン情報 */}
        {chordTones.length > 0 && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">コード構成音</h3>
            <div className="flex flex-wrap gap-3">
              {chordTones.map((tone, index) => (
                <div
                  key={index}
                  className={`px-5 py-3 rounded-lg font-bold shadow-sm ${
                    tone.degreeLabel === '1'
                      ? 'bg-yellow-400 text-black border-2 border-yellow-600'
                      : 'bg-blue-500 text-white'
                  }`}
                >
                  <div className={`text-xs font-semibold mb-1 ${tone.degreeLabel === '1' ? 'text-gray-700' : 'text-blue-100'}`}>
                    {tone.degreeLabel}
                  </div>
                  <div className="text-base">
                    {tone.spelling.letter}
                    {tone.spelling.accidental > 0 && '♯'.repeat(tone.spelling.accidental)}
                    {tone.spelling.accidental < 0 && '♭'.repeat(Math.abs(tone.spelling.accidental))}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 text-base font-medium text-gray-700">
              ボイシング候補数: <span className="text-green-600 font-bold">{voicingPool.length}件</span>
            </div>
          </div>
        )}

        {/* 響きを確認ボタン */}
        <div className="text-center mb-8">
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-2">
            <button
              onClick={handlePlayBasicTones}
              disabled={isPlaying || chordTones.length === 0}
              className={`px-6 py-3 text-lg font-bold rounded-lg shadow-lg transition-all duration-200 ${
                isPlaying || chordTones.length === 0
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-blue-500 text-white hover:bg-blue-600 hover:shadow-xl hover:scale-105 active:scale-95'
              }`}
            >
              {isPlaying ? '再生中...' : '🎼 基本の響き'}
            </button>

            <button
              onClick={handlePlayVoicing}
              disabled={isPlaying || voicingPool.length === 0}
              className={`px-8 py-4 text-xl font-bold rounded-lg shadow-lg transition-all duration-200 ${
                isPlaying || voicingPool.length === 0
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-green-500 text-white hover:bg-green-600 hover:shadow-xl hover:scale-105 active:scale-95'
              }`}
            >
              {isPlaying ? '再生中...' : '🎵 ボイシング確認'}
            </button>
          </div>

          <div className="text-sm text-gray-500 space-y-1">
            <p>基本の響き: コード構成音を下から順に再生</p>
            <p>ボイシング確認: ランダムなボイシングをアルペジオで再生</p>
          </div>
        </div>

        {/* 現在のボイシング情報 */}
        {currentVoicing && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <h3 className="text-lg font-semibold text-gray-800 mb-3">現在のボイシング</h3>
            <div className="space-y-3">
              <div className="text-base font-medium text-gray-700">
                スコア: <span className="text-green-600 font-bold">{currentVoicing.score}点</span>
              </div>
              <div className="text-base font-medium text-gray-700">
                押さえている弦: <span className="text-blue-600 font-bold">{currentVoicing.positions.length}本</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {currentVoicing.positions
                  .sort((a, b) => a.stringIndex - b.stringIndex)
                  .map((pos, index) => (
                    <div key={index} className="text-sm bg-blue-100 text-blue-800 font-semibold px-3 py-2 rounded-lg border border-blue-300">
                      {pos.stringIndex + 1}弦-{pos.fret}F ({pos.degreeLabel})
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

        {/* 指板 */}
        <div className="mb-8">
          <ChordFretboard
            chordTones={chordTones}
            highlightPositions={currentVoicing?.positions || []}
            tuningStrings={STANDARD_TUNING_PC}
            numFrets={12}
          />
        </div>

        {/* フッター */}
        <div className="text-center text-sm text-gray-500 mt-12 space-y-2">
          <p>
            <a
              href="/voicing-eval"
              className="text-purple-600 hover:underline font-semibold"
            >
              🔧 ボイシング評価ツール（開発用）
            </a>
          </p>
          <p>
            ギタースケール版は
            <a
              href="http://localhost:3000"
              className="text-blue-600 hover:underline ml-1"
              target="_blank"
              rel="noopener noreferrer"
            >
              こちら
            </a>
          </p>
        </div>
      </main>
    </div>
  );
}
