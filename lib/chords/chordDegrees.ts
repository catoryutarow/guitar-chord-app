/**
 * ChordDegrees: ChordSpecから度数ラベル配列を生成
 *
 * 絶対方針:
 * 1. Triadは必須（6種類）
 * 2. Seventhはoptional（4種類）
 * 3. Tensionは奇数表記（9/11/13）を内部でも許可
 * 4. Omitsは最後に適用
 * 5. bb7は「メジャースケール上の7度音名」起点で2回フラット（pitch class起点禁止）
 */

import { ChordSpec, TriadType, SeventhType, Tension, Omit } from './chordSpec';

/**
 * Triad定義（6種類）
 */
const triadDegrees: Record<TriadType, string[]> = {
  major: ["1", "3", "5"],
  minor: ["1", "b3", "5"],
  diminished: ["1", "b3", "b5"],
  augmented: ["1", "3", "#5"],
  sus2: ["1", "2", "5"],
  sus4: ["1", "4", "5"],
} as const;

/**
 * Seventh定義（4種類）
 */
const seventhDegrees: Record<SeventhType, string[]> = {
  none: [],
  M7: ["7"],
  m7: ["b7"],
  dim7: ["bb7"],
} as const;

/**
 * Tension定義（奇数表記を許可）
 */
const tensionDegrees: Record<Tension, string> = {
  b9: "b9",
  9: "9",
  "#9": "#9",
  11: "11",
  "#11": "#11",
  b13: "b13",
  13: "13",
} as const;

/**
 * ChordSpecから度数ラベル配列を生成
 *
 * @param spec - コード仕様
 * @returns 度数ラベル配列（重複なし、順序は1,2,3,4,5,6,7,9,11,13の順）
 */
export function buildChordDegrees(spec: ChordSpec): string[] {
  const degreeSet = new Set<string>();

  // 1. Triadを追加（必須）
  triadDegrees[spec.triad].forEach(d => degreeSet.add(d));

  // 2. Seventhを追加（optional）
  seventhDegrees[spec.seventh].forEach(d => degreeSet.add(d));

  // 3. Tensionsを追加
  spec.tensions.forEach(t => degreeSet.add(tensionDegrees[t]));

  // 4. Omitsを適用（最後に削除）
  for (const omit of spec.omits) {
    if (omit === "omit3") {
      degreeSet.delete("3");
      degreeSet.delete("b3");
    }
    if (omit === "omit5") {
      degreeSet.delete("5");
      degreeSet.delete("b5");
      degreeSet.delete("#5");
    }
    if (omit === "omit7") {
      degreeSet.delete("7");
      degreeSet.delete("b7");
      degreeSet.delete("bb7");
    }
  }

  // 5. 配列に変換して返す（順序は後で整列可能）
  return Array.from(degreeSet);
}

/**
 * 度数ラベルを標準順序でソート
 * 順序: 1, b2, 2, #2, b3, 3, #3, b4, 4, #4, b5, 5, #5, b6, 6, #6, bb7, b7, 7, b9, 9, #9, 11, #11, b13, 13
 */
export function sortDegreeLabels(degrees: string[]): string[] {
  const order: Record<string, number> = {
    "1": 10,
    "b2": 20, "2": 21, "#2": 22,
    "b3": 30, "3": 31, "#3": 32,
    "b4": 40, "4": 41, "#4": 42,
    "b5": 50, "5": 51, "#5": 52,
    "b6": 60, "6": 61, "#6": 62,
    "bb7": 70, "b7": 71, "7": 72,
    "b9": 90, "9": 91, "#9": 92,
    "11": 111, "#11": 112,
    "b13": 130, "13": 131,
  };

  return degrees.sort((a, b) => {
    const orderA = order[a] ?? 999;
    const orderB = order[b] ?? 999;
    return orderA - orderB;
  });
}
