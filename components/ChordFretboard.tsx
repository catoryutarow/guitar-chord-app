'use client';

import { useState } from 'react';
import { ChordTone } from '@/lib/chords/buildChordTones';
import { FretPos } from '@/lib/voicing/guitarVoicing';
import { getPitchClass } from '@/lib/pitchSpelling';

interface ChordFretboardProps {
  chordTones: ChordTone[];
  highlightPositions?: FretPos[];
  tuningStrings: number[]; // pitch class配列 (low -> high)
  numFrets?: number;
}

export default function ChordFretboard({
  chordTones,
  highlightPositions = [],
  tuningStrings,
  numFrets = 12,
}: ChordFretboardProps) {
  const fretMarkers = [3, 5, 7, 9, 12, 15, 17, 19, 21];
  const doubleFretMarkers = [12];
  const [isRotated, setIsRotated] = useState(false);

  // 弦を逆順にして表示（上から高音弦、下から低音弦）
  const reversedTuning = [...tuningStrings].reverse();

  const toggleRotation = () => {
    setIsRotated(!isRotated);
  };

  // 指定されたstringIndexとfretがハイライトされているかチェック
  const isHighlighted = (stringIndex: number, fret: number): FretPos | undefined => {
    return highlightPositions.find(
      (pos) => pos.stringIndex === stringIndex && pos.fret === fret
    );
  };

  // 指定されたpitch classがコードトーンに含まれるかチェック
  const getChordTone = (pitchClass: number): ChordTone | undefined => {
    return chordTones.find((tone) => tone.pitchClass === pitchClass);
  };

  // 指板のレンダリング関数
  const renderFretboard = () => (
    <div className="min-w-[900px] relative bg-gradient-to-r from-gray-700 to-gray-600 rounded-lg p-6 shadow-2xl">
      {/* ヘッドストック */}
      <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-gray-800 to-gray-700 rounded-l-lg" />

      {/* 弦とフレット */}
      <div className="ml-8 relative">
        {/* フレット番号 */}
        <div className="flex mb-2">
          <div className="w-12"></div>
          {Array.from({ length: numFrets + 1 }, (_, fret) => (
            <div key={fret} className="flex-1 text-center">
              {fret > 0 && (
                <span className="text-xs text-gray-300 font-semibold">{fret}</span>
              )}
            </div>
          ))}
        </div>

        {/* 各弦 */}
        {reversedTuning.map((openStringPC, displayIndex) => {
          const actualStringIndex = tuningStrings.length - 1 - displayIndex;

          return (
            <div key={displayIndex} className="relative mb-3">
              <div className="flex items-center">
                <div className="w-12 text-white font-semibold text-sm text-center">
                  弦{actualStringIndex + 1}
                </div>

                <div className="flex-1 relative">
                  <div
                    className="absolute top-1/2 left-0 right-0 bg-gray-400"
                    style={{ height: `${1 + (reversedTuning.length - 1 - displayIndex) * 0.3}px` }}
                  />

                  <div className="flex relative">
                    {Array.from({ length: numFrets + 1 }, (_, fret) => {
                      const pitchClass = (openStringPC + fret) % 12;
                      const chordTone = getChordTone(pitchClass);
                      const highlighted = isHighlighted(actualStringIndex, fret);
                      const isRoot = chordTone?.degreeLabel === '1';

                      return (
                        <div key={fret} className="flex-1 relative h-12 flex items-center justify-center">
                          {fret > 0 && (
                            <div className="absolute left-0 top-0 bottom-0 w-1 bg-gray-300" />
                          )}

                          {highlighted && (
                            <div className="relative z-10">
                              <div
                                className={`
                                  w-10 h-10 rounded-full flex flex-col items-center justify-center
                                  font-bold shadow-xl transition-all duration-300
                                  ${isRoot
                                    ? 'bg-yellow-400 text-black ring-4 ring-yellow-600'
                                    : 'bg-yellow-300 text-black ring-3 ring-yellow-500'
                                  }
                                  hover:scale-110 animate-pulse
                                `}
                              >
                                <span className="text-[10px] font-extrabold">{highlighted.degreeLabel}</span>
                                <span className="text-xs font-extrabold">{fret === 0 ? 'O' : fret}</span>
                              </div>
                            </div>
                          )}

                          {!highlighted && chordTone && (
                            <div className="relative z-10">
                              <div
                                className={`
                                  w-8 h-8 rounded-full flex items-center justify-center
                                  font-bold transition-all hover:scale-110
                                  ${isRoot
                                    ? 'bg-blue-600 text-white ring-2 ring-blue-700 shadow-lg'
                                    : 'bg-blue-500 text-white shadow-md'
                                  }
                                `}
                              >
                                <span className="text-xs font-bold">{chordTone.degreeLabel}</span>
                              </div>
                            </div>
                          )}

                          {displayIndex === 2 && fret > 0 && fretMarkers.includes(fret) && (
                            <div className="absolute bottom-[-20px] left-1/2 transform -translate-x-1/2">
                              {doubleFretMarkers.includes(fret) ? (
                                <div className="flex gap-1">
                                  <div className="w-2 h-2 rounded-full bg-gray-400" />
                                  <div className="w-2 h-2 rounded-full bg-gray-400" />
                                </div>
                              ) : (
                                <div className="w-2 h-2 rounded-full bg-gray-400" />
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="relative">
      {/* 回転ボタン（モバイル用） */}
      <div className="md:hidden text-center mb-2">
        <button
          onClick={toggleRotation}
          className="inline-flex items-center text-xs text-gray-700 bg-white rounded-full px-4 py-2 shadow hover:bg-gray-50 active:bg-gray-100 transition-colors"
        >
          <svg
            className={`w-4 h-4 mr-1 transition-transform duration-300 ${isRotated ? 'rotate-90' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          {isRotated ? '元に戻す' : '回転'}
        </button>
      </div>

      {/* 回転時フルスクリーンオーバーレイ（モバイル専用） */}
      {isRotated && (
        <div className="md:hidden fixed inset-0 z-50 bg-gray-900 flex items-center justify-center">
          <div className="absolute top-4 right-4 z-60">
            <button
              onClick={toggleRotation}
              className="inline-flex items-center text-xs text-white bg-gray-800 bg-opacity-80 rounded-full px-4 py-2 shadow-lg hover:bg-opacity-100 active:bg-gray-700 transition-colors"
            >
              <svg
                className="w-4 h-4 mr-1 transform rotate-90"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
              元に戻す
            </button>
          </div>

          <div
            style={{
              transform: 'rotate(-90deg)',
              transformOrigin: 'center center',
              width: '100vh',
              height: '100vw',
              maxWidth: '100vh',
              maxHeight: '100vw',
            }}
          >
            <div className="w-full h-full overflow-x-auto overflow-y-hidden flex items-center">
              <div className="py-4 px-4">
                {renderFretboard()}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 通常表示 */}
      <div className={isRotated ? 'hidden md:block' : 'w-full'}>
        <div className="w-full overflow-x-auto pb-4 scrollbar-thin scrollbar-thumb-gray-400 scrollbar-track-gray-200">
          {renderFretboard()}
        </div>
      </div>
    </div>
  );
}
