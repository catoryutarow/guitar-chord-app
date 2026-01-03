/**
 * ChordSpec: コード構造の定義
 *
 * 仕様:
 * - Triad（必須）: major, minor, diminished, augmented, sus2, sus4
 * - Seventh（optional）: none, M7, m7, dim7
 * - Tensions（optional）: b9, 9, #9, 11, #11, b13, 13
 * - Omits（optional）: omit3, omit5, omit7
 */

export type TriadType = "major" | "minor" | "diminished" | "augmented" | "sus2" | "sus4";
export type SeventhType = "none" | "M7" | "m7" | "dim7";
export type Tension = "b9" | "9" | "#9" | "11" | "#11" | "b13" | "13";
export type Omit = "omit3" | "omit5" | "omit7";

export interface ChordSpec {
  root: string;         // 音名表記 ("C", "Eb", "F#", "Cb", etc.)
  triad: TriadType;
  seventh: SeventhType;
  tensions: Tension[];
  omits: Omit[];
}
