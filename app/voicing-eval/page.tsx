'use client';

import { useState, useMemo } from 'react';
import { ChordSpec } from '@/lib/chords/chordSpec';
import { buildChordTones } from '@/lib/chords/buildChordTones';
import { generateVoicingPool, GuitarVoicing } from '@/lib/voicing/guitarVoicing';
import { getPitchClass, parsePitchSpelling } from '@/lib/pitchSpelling';
import { createVoicingEvaluation, getChordName } from '@/lib/voicing/voicingEvaluation';
import { useVoicingEvaluation } from '@/hooks/useVoicingEvaluation';
import ChordFretboard from '@/components/ChordFretboard';
import ChordSelector from '@/components/ChordSelector';
import { playMidiArpeggio } from '@/lib/audio';

// 標準6弦ギターのチューニング
const STANDARD_TUNING_PC = [4, 9, 2, 7, 11, 4]; // E A D G B E

// よく使うコードのリストを生成
const COMMON_ROOTS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const COMMON_CHORDS: ChordSpec[] = [];

// メジャー/マイナー
COMMON_ROOTS.forEach(root => {
  COMMON_CHORDS.push({ root, triad: 'major', seventh: 'none', tensions: [], omits: [] });
  COMMON_CHORDS.push({ root, triad: 'minor', seventh: 'none', tensions: [], omits: [] });
});

// セブンス
COMMON_ROOTS.forEach(root => {
  COMMON_CHORDS.push({ root, triad: 'major', seventh: 'M7', tensions: [], omits: [] });
  COMMON_CHORDS.push({ root, triad: 'minor', seventh: 'm7', tensions: [], omits: [] });
});

// dim, aug
COMMON_ROOTS.forEach(root => {
  COMMON_CHORDS.push({ root, triad: 'diminished', seventh: 'none', tensions: [], omits: [] });
  COMMON_CHORDS.push({ root, triad: 'diminished', seventh: 'dim7', tensions: [], omits: [] });
  COMMON_CHORDS.push({ root, triad: 'augmented', seventh: 'none', tensions: [], omits: [] });
});

// sus
COMMON_ROOTS.forEach(root => {
  COMMON_CHORDS.push({ root, triad: 'sus2', seventh: 'none', tensions: [], omits: [] });
  COMMON_CHORDS.push({ root, triad: 'sus4', seventh: 'none', tensions: [], omits: [] });
});

export default function VoicingEvalPage() {
  const [currentChordSpec, setCurrentChordSpec] = useState<ChordSpec>({
    root: 'C',
    triad: 'major',
    seventh: 'none',
    tensions: [],
    omits: [],
  });
  const [currentVoicingIndex, setCurrentVoicingIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showVoicingList, setShowVoicingList] = useState(false);
  const [showChordList, setShowChordList] = useState(false);
  const { dataset, isLoaded, addOrUpdateEvaluation, exportData, clearEvaluations, stats } = useVoicingEvaluation();

  // 現在のコードのボイシングpool生成
  const voicingPool = useMemo(() => {
    try {
      const chordTones = buildChordTones(currentChordSpec);
      const rootSpelling = parsePitchSpelling(currentChordSpec.root);
      const rootPC = getPitchClass(rootSpelling);
      const hasSus = currentChordSpec.triad === 'sus2' || currentChordSpec.triad === 'sus4';

      return generateVoicingPool(chordTones, STANDARD_TUNING_PC, rootPC, hasSus, 300, 50);
    } catch (error) {
      console.error('Error generating voicing pool:', error);
      return [];
    }
  }, [currentChordSpec]);

  const currentVoicing: GuitarVoicing | null = voicingPool[currentVoicingIndex] || null;

  // コードトーン
  const chordTones = useMemo(() => {
    try {
      return buildChordTones(currentChordSpec);
    } catch (error) {
      console.error('Error building chord tones:', error);
      return [];
    }
  }, [currentChordSpec]);

  // 現在のボイシングの評価状態を取得
  const currentEvaluation = currentVoicing
    ? dataset.evaluations.find((e) => e.signature === currentVoicing.signature)
    : null;

  // 各ボイシングの評価状態を計算（現在のコード用）
  const voicingEvaluationStatus = useMemo(() => {
    return voicingPool.map((voicing) => {
      const evaluation = dataset.evaluations.find((e) => e.signature === voicing.signature);
      return {
        voicing,
        evaluation: evaluation?.evaluation || null,
      };
    });
  }, [voicingPool, dataset.evaluations]);

  // 統計情報（現在のコード用）
  const currentChordStats = useMemo(() => {
    const evaluated = voicingEvaluationStatus.filter((v) => v.evaluation !== null).length;
    const ok = voicingEvaluationStatus.filter((v) => v.evaluation === 'ok').length;
    const ng = voicingEvaluationStatus.filter((v) => v.evaluation === 'ng').length;
    const unevaluated = voicingPool.length - evaluated;
    return { total: voicingPool.length, evaluated, ok, ng, unevaluated };
  }, [voicingEvaluationStatus, voicingPool.length]);

  // コードごとの評価統計
  const chordEvaluationStats = useMemo(() => {
    return COMMON_CHORDS.map((chord) => {
      const chordName = getChordName(chord);
      // このコードのボイシングを生成して評価状況をチェック
      try {
        const chordTones = buildChordTones(chord);
        const rootSpelling = parsePitchSpelling(chord.root);
        const rootPC = getPitchClass(rootSpelling);
        const hasSus = chord.triad === 'sus2' || chord.triad === 'sus4';
        const pool = generateVoicingPool(chordTones, STANDARD_TUNING_PC, rootPC, hasSus, 300, 50);

        let evaluated = 0;
        let ok = 0;
        let ng = 0;

        pool.forEach((voicing) => {
          const evaluation = dataset.evaluations.find((e) => e.signature === voicing.signature);
          if (evaluation) {
            evaluated++;
            if (evaluation.evaluation === 'ok') ok++;
            if (evaluation.evaluation === 'ng') ng++;
          }
        });

        const total = pool.length;
        const unevaluated = total - evaluated;
        const progress = total > 0 ? (evaluated / total) * 100 : 0;

        return {
          chord,
          chordName,
          total,
          evaluated,
          ok,
          ng,
          unevaluated,
          progress,
        };
      } catch (error) {
        return {
          chord,
          chordName,
          total: 0,
          evaluated: 0,
          ok: 0,
          ng: 0,
          unevaluated: 0,
          progress: 0,
        };
      }
    });
  }, [dataset.evaluations]);

  // 音を再生
  const handlePlay = async () => {
    if (!currentVoicing) return;

    setIsPlaying(true);
    try {
      await playMidiArpeggio(currentVoicing.midiNotes, '1n');
    } catch (error) {
      console.error('Error playing voicing:', error);
    } finally {
      setIsPlaying(false);
    }
  };

  // 評価を記録
  const handleEvaluate = (evaluation: 'ok' | 'ng') => {
    if (!currentVoicing) return;

    const voicingEval = createVoicingEvaluation(currentVoicing, currentChordSpec);
    voicingEval.evaluation = evaluation;

    addOrUpdateEvaluation(voicingEval);

    // 次のボイシングへ
    goToNext();
  };

  // コード変更時のハンドラ
  const handleChordChange = (newSpec: ChordSpec) => {
    setCurrentChordSpec(newSpec);
    setCurrentVoicingIndex(0); // 新しいコードに変更したら最初のボイシングから
  };

  // スキップ
  const handleSkip = () => {
    goToNext();
  };

  // 次へ
  const goToNext = () => {
    if (currentVoicingIndex < voicingPool.length - 1) {
      setCurrentVoicingIndex(currentVoicingIndex + 1);
    } else {
      alert('このコードのボイシングをすべて確認しました！別のコードを選択してください。');
    }
  };

  // 前へ
  const goToPrevious = () => {
    if (currentVoicingIndex > 0) {
      setCurrentVoicingIndex(currentVoicingIndex - 1);
    }
  };

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-100 flex items-center justify-center">
        <p className="text-gray-600">読み込み中...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-100">
      <main className="container mx-auto px-4 py-8">
        {/* ヘッダー */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            ボイシング評価ツール
          </h1>
          <p className="text-gray-600">
            コードを選択して、1つずつボイシングを確認・評価してください
          </p>
        </div>

        {/* コードセレクタ */}
        <div className="mb-8">
          <ChordSelector chordSpec={currentChordSpec} onChange={handleChordChange} />
        </div>

        {/* 統計情報 */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h3 className="text-lg font-bold text-gray-800 mb-4">全体統計</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600">{stats.total}</div>
              <div className="text-sm text-gray-600">総評価数</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-green-600">{stats.ok}</div>
              <div className="text-sm text-gray-600">あり</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-red-600">{stats.ng}</div>
              <div className="text-sm text-gray-600">なし</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-gray-600">{stats.pending}</div>
              <div className="text-sm text-gray-600">未評価</div>
            </div>
          </div>

          {/* データ管理ボタン */}
          <div className="flex flex-wrap gap-3 mt-6 justify-center">
            <button
              onClick={exportData}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm"
            >
              データをエクスポート
            </button>
            <button
              onClick={() => {
                if (confirm('すべての評価データを削除しますか？')) {
                  clearEvaluations();
                }
              }}
              className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors text-sm"
            >
              データをクリア
            </button>
            <a
              href="/"
              className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors text-sm"
            >
              メインページへ
            </a>
          </div>
        </div>

        {/* コード別評価一覧 */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-gray-800">コード別評価状況</h3>
            <button
              onClick={() => setShowChordList(!showChordList)}
              className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors text-sm"
            >
              {showChordList ? 'コード一覧を閉じる' : 'コード一覧を表示'}
            </button>
          </div>

          {showChordList && (
            <div className="mt-6 border-t pt-6">
              <div className="max-h-96 overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {chordEvaluationStats.map((stat, index) => {
                    const isCurrentChord =
                      stat.chord.root === currentChordSpec.root &&
                      stat.chord.triad === currentChordSpec.triad &&
                      stat.chord.seventh === currentChordSpec.seventh &&
                      JSON.stringify(stat.chord.tensions) === JSON.stringify(currentChordSpec.tensions) &&
                      JSON.stringify(stat.chord.omits) === JSON.stringify(currentChordSpec.omits);

                    const isCompleted = stat.progress === 100;
                    const isStarted = stat.evaluated > 0;

                    return (
                      <div
                        key={index}
                        className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                          isCurrentChord
                            ? 'border-purple-500 bg-purple-50'
                            : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                        }`}
                        onClick={() => {
                          setCurrentChordSpec(stat.chord);
                          setCurrentVoicingIndex(0);
                        }}
                      >
                        {/* ヘッダー */}
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            {/* チェックボックス */}
                            <div className="flex-shrink-0">
                              {isCompleted ? (
                                <div className="w-5 h-5 rounded bg-green-500 flex items-center justify-center text-white text-xs">
                                  ✓
                                </div>
                              ) : isStarted ? (
                                <div className="w-5 h-5 rounded bg-yellow-500 flex items-center justify-center text-white text-xs">
                                  ⋯
                                </div>
                              ) : (
                                <div className="w-5 h-5 rounded border-2 border-gray-300 bg-white" />
                              )}
                            </div>

                            {/* コード名 */}
                            <h4 className="font-bold text-gray-800">{stat.chordName}</h4>
                          </div>
                        </div>

                        {/* 統計 */}
                        <div className="grid grid-cols-3 gap-2 mb-2 text-xs">
                          <div className="text-center">
                            <div className="font-bold text-green-600">{stat.ok}</div>
                            <div className="text-gray-500">あり</div>
                          </div>
                          <div className="text-center">
                            <div className="font-bold text-red-600">{stat.ng}</div>
                            <div className="text-gray-500">なし</div>
                          </div>
                          <div className="text-center">
                            <div className="font-bold text-orange-600">{stat.unevaluated}</div>
                            <div className="text-gray-500">未評価</div>
                          </div>
                        </div>

                        {/* 進捗バー */}
                        <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden mb-1">
                          <div
                            className="h-full bg-gradient-to-r from-green-400 to-green-600"
                            style={{ width: `${stat.progress}%` }}
                          />
                        </div>
                        <div className="text-xs text-gray-500 text-center">
                          {stat.evaluated}/{stat.total} ({Math.round(stat.progress)}%)
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 現在のコードの統計 */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-gray-800">
              {getChordName(currentChordSpec)} の評価状況
            </h3>
            <button
              onClick={() => setShowVoicingList(!showVoicingList)}
              className="px-4 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 transition-colors text-sm"
            >
              {showVoicingList ? '一覧を閉じる' : '一覧を表示'}
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{currentChordStats.total}</div>
              <div className="text-sm text-gray-600">総数</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{currentChordStats.ok}</div>
              <div className="text-sm text-gray-600">あり</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{currentChordStats.ng}</div>
              <div className="text-sm text-gray-600">なし</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">{currentChordStats.unevaluated}</div>
              <div className="text-sm text-gray-600">未評価</div>
            </div>
          </div>

          {/* 進捗バー */}
          <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
            <div className="h-full flex">
              <div
                className="bg-green-500"
                style={{ width: `${(currentChordStats.ok / currentChordStats.total) * 100}%` }}
              />
              <div
                className="bg-red-500"
                style={{ width: `${(currentChordStats.ng / currentChordStats.total) * 100}%` }}
              />
            </div>
          </div>
          <div className="text-center text-sm text-gray-600 mt-2">
            評価済み: {currentChordStats.evaluated}/{currentChordStats.total} ({Math.round((currentChordStats.evaluated / currentChordStats.total) * 100)}%)
          </div>

          {/* ボイシング一覧 */}
          {showVoicingList && (
            <div className="mt-6 border-t pt-6">
              <div className="max-h-96 overflow-y-auto">
                <div className="space-y-2">
                  {voicingEvaluationStatus.map((item, index) => {
                    const isCurrentVoicing = index === currentVoicingIndex;
                    const posStr = item.voicing.positions
                      .sort((a, b) => a.stringIndex - b.stringIndex)
                      .map((p) => `${p.stringIndex + 1}弦${p.fret}F`)
                      .join(' ');

                    return (
                      <div
                        key={index}
                        className={`flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all ${
                          isCurrentVoicing
                            ? 'border-indigo-500 bg-indigo-50'
                            : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                        }`}
                        onClick={() => setCurrentVoicingIndex(index)}
                      >
                        {/* チェックボックス/ステータス */}
                        <div className="flex-shrink-0">
                          {item.evaluation === 'ok' ? (
                            <div className="w-6 h-6 rounded bg-green-500 flex items-center justify-center text-white text-sm">
                              ✓
                            </div>
                          ) : item.evaluation === 'ng' ? (
                            <div className="w-6 h-6 rounded bg-red-500 flex items-center justify-center text-white text-sm">
                              ✗
                            </div>
                          ) : (
                            <div className="w-6 h-6 rounded border-2 border-gray-300 bg-white" />
                          )}
                        </div>

                        {/* 番号 */}
                        <div className="flex-shrink-0 w-12 text-sm font-semibold text-gray-600">
                          #{index + 1}
                        </div>

                        {/* スコア */}
                        <div className="flex-shrink-0 w-16 text-sm font-bold text-green-600">
                          {item.voicing.score}点
                        </div>

                        {/* ポジション */}
                        <div className="flex-1 text-sm text-gray-700 font-mono">
                          {posStr}
                        </div>

                        {/* 度数表示 */}
                        <div className="flex-shrink-0 text-xs text-gray-500">
                          {item.voicing.positions.length}弦
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 評価セクション */}
        {currentVoicing ? (
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            {/* コード情報 */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-2xl font-bold text-gray-800">
                  {getChordName(currentChordSpec)}
                </h2>
                <div className="text-sm text-gray-600">
                  ボイシング {currentVoicingIndex + 1}/{voicingPool.length}
                </div>
              </div>

              {currentEvaluation && (
                <div className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${
                  currentEvaluation.evaluation === 'ok'
                    ? 'bg-green-100 text-green-800'
                    : 'bg-red-100 text-red-800'
                }`}>
                  評価済み: {currentEvaluation.evaluation === 'ok' ? 'あり' : 'なし'}
                </div>
              )}
            </div>

            {/* ボイシング情報 */}
            <div className="grid md:grid-cols-2 gap-6 mb-6">
              <div className="space-y-3">
                <div>
                  <span className="text-sm text-gray-600">スコア:</span>
                  <span className="ml-2 text-lg font-bold text-green-600">{currentVoicing.score}点</span>
                </div>
                <div>
                  <span className="text-sm text-gray-600">押さえる弦:</span>
                  <span className="ml-2 text-lg font-bold text-blue-600">{currentVoicing.positions.length}本</span>
                </div>
                <div>
                  <span className="text-sm text-gray-600">ポジション:</span>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {currentVoicing.positions
                      .sort((a, b) => a.stringIndex - b.stringIndex)
                      .map((pos, index) => (
                        <div key={index} className="text-sm bg-blue-100 text-blue-800 font-semibold px-3 py-1 rounded-lg">
                          {pos.stringIndex + 1}弦-{pos.fret}F ({pos.degreeLabel})
                        </div>
                      ))}
                  </div>
                </div>
              </div>

              {/* 再生ボタン */}
              <div className="flex items-center justify-center">
                <button
                  onClick={handlePlay}
                  disabled={isPlaying}
                  className={`px-8 py-4 text-xl font-bold rounded-lg shadow-lg transition-all ${
                    isPlaying
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      : 'bg-purple-500 text-white hover:bg-purple-600 hover:scale-105'
                  }`}
                >
                  {isPlaying ? '再生中...' : '🔊 音を聞く'}
                </button>
              </div>
            </div>

            {/* 指板表示 */}
            <div className="mb-6">
              <ChordFretboard
                chordTones={chordTones}
                highlightPositions={currentVoicing.positions}
                tuningStrings={STANDARD_TUNING_PC}
                numFrets={12}
              />
            </div>

            {/* 評価ボタン */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => handleEvaluate('ok')}
                className="px-8 py-4 text-xl font-bold bg-green-500 text-white rounded-lg shadow-lg hover:bg-green-600 hover:scale-105 transition-all"
              >
                ✅ あり（押さえられる）
              </button>
              <button
                onClick={() => handleEvaluate('ng')}
                className="px-8 py-4 text-xl font-bold bg-red-500 text-white rounded-lg shadow-lg hover:bg-red-600 hover:scale-105 transition-all"
              >
                ❌ なし（押さえにくい）
              </button>
              <button
                onClick={handleSkip}
                className="px-8 py-4 text-xl font-bold bg-gray-400 text-white rounded-lg shadow-lg hover:bg-gray-500 hover:scale-105 transition-all"
              >
                ⏭️ スキップ
              </button>
            </div>

            {/* ナビゲーション */}
            <div className="flex gap-4 justify-center mt-6">
              <button
                onClick={goToPrevious}
                disabled={currentVoicingIndex === 0}
                className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
              >
                ← 前へ
              </button>
              <button
                onClick={goToNext}
                disabled={currentVoicingIndex === voicingPool.length - 1}
                className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
              >
                次へ →
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-md p-6 text-center">
            <p className="text-gray-600">ボイシングが見つかりませんでした。</p>
          </div>
        )}
      </main>
    </div>
  );
}
