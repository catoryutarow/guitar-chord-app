'use client';

import { ChordSpec, TriadType, SeventhType, Tension, Omit } from '@/lib/chords/chordSpec';

interface ChordSelectorProps {
  chordSpec: ChordSpec;
  onChange: (spec: ChordSpec) => void;
}

const NOTES = ['C', 'C#', 'Db', 'D', 'D#', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'G#', 'Ab', 'A', 'A#', 'Bb', 'B', 'Cb'];

const TRIADS: { value: TriadType; label: string }[] = [
  { value: 'major', label: 'メジャー (Major)' },
  { value: 'minor', label: 'マイナー (Minor)' },
  { value: 'diminished', label: 'ディミニッシュ (Dim)' },
  { value: 'augmented', label: 'オーギュメント (Aug)' },
  { value: 'sus2', label: 'サスツー (sus2)' },
  { value: 'sus4', label: 'サスフォー (sus4)' },
];

const SEVENTHS: { value: SeventhType; label: string }[] = [
  { value: 'none', label: 'なし' },
  { value: 'M7', label: 'メジャー7th (M7)' },
  { value: 'm7', label: 'マイナー7th (m7)' },
  { value: 'dim7', label: 'ディミニッシュ7th (dim7)' },
];

const TENSIONS: { value: Tension; label: string }[] = [
  { value: 'b9', label: '♭9' },
  { value: '9', label: '9' },
  { value: '#9', label: '♯9' },
  { value: '11', label: '11' },
  { value: '#11', label: '♯11' },
  { value: 'b13', label: '♭13' },
  { value: '13', label: '13' },
];

const OMITS: { value: Omit; label: string }[] = [
  { value: 'omit3', label: 'omit3' },
  { value: 'omit5', label: 'omit5' },
  { value: 'omit7', label: 'omit7' },
];

export default function ChordSelector({ chordSpec, onChange }: ChordSelectorProps) {
  const updateRoot = (root: string) => {
    onChange({ ...chordSpec, root });
  };

  const updateTriad = (triad: TriadType) => {
    onChange({ ...chordSpec, triad });
  };

  const updateSeventh = (seventh: SeventhType) => {
    onChange({ ...chordSpec, seventh });
  };

  const toggleTension = (tension: Tension) => {
    const tensions = chordSpec.tensions.includes(tension)
      ? chordSpec.tensions.filter((t) => t !== tension)
      : [...chordSpec.tensions, tension];
    onChange({ ...chordSpec, tensions });
  };

  const toggleOmit = (omit: Omit) => {
    const omits = chordSpec.omits.includes(omit)
      ? chordSpec.omits.filter((o) => o !== omit)
      : [...chordSpec.omits, omit];
    onChange({ ...chordSpec, omits });
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">コード選択</h2>

      {/* ルート音 */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">ルート音</label>
        <select
          value={chordSpec.root}
          onChange={(e) => updateRoot(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {NOTES.map((note) => (
            <option key={note} value={note}>
              {note}
            </option>
          ))}
        </select>
      </div>

      {/* Triad（必須） */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Triad（必須）</label>
        <select
          value={chordSpec.triad}
          onChange={(e) => updateTriad(e.target.value as TriadType)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {TRIADS.map((triad) => (
            <option key={triad.value} value={triad.value}>
              {triad.label}
            </option>
          ))}
        </select>
      </div>

      {/* Seventh */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Seventh</label>
        <select
          value={chordSpec.seventh}
          onChange={(e) => updateSeventh(e.target.value as SeventhType)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {SEVENTHS.map((seventh) => (
            <option key={seventh.value} value={seventh.value}>
              {seventh.label}
            </option>
          ))}
        </select>
      </div>

      {/* Tensions */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Tensions（複数選択可）</label>
        <div className="flex flex-wrap gap-2">
          {TENSIONS.map((tension) => (
            <button
              key={tension.value}
              onClick={() => toggleTension(tension.value)}
              className={`px-4 py-2 rounded-lg font-semibold text-sm transition-colors ${
                chordSpec.tensions.includes(tension.value)
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              {tension.label}
            </button>
          ))}
        </div>
      </div>

      {/* Omits */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Omits（複数選択可）</label>
        <div className="flex flex-wrap gap-2">
          {OMITS.map((omit) => (
            <button
              key={omit.value}
              onClick={() => toggleOmit(omit.value)}
              className={`px-4 py-2 rounded-lg font-semibold text-sm transition-colors ${
                chordSpec.omits.includes(omit.value)
                  ? 'bg-red-500 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              {omit.label}
            </button>
          ))}
        </div>
      </div>

      {/* コード名表示 */}
      <div className="pt-4 border-t border-gray-200">
        <p className="text-sm text-gray-600">選択中のコード:</p>
        <p className="text-2xl font-bold text-blue-600">
          {chordSpec.root}
          {chordSpec.triad === 'minor' && 'm'}
          {chordSpec.triad === 'diminished' && 'dim'}
          {chordSpec.triad === 'augmented' && 'aug'}
          {chordSpec.triad === 'sus2' && 'sus2'}
          {chordSpec.triad === 'sus4' && 'sus4'}
          {chordSpec.seventh === 'M7' && 'M7'}
          {chordSpec.seventh === 'm7' && '7'}
          {chordSpec.seventh === 'dim7' && 'dim7'}
          {chordSpec.tensions.length > 0 && `(${chordSpec.tensions.join(',')})`}
          {chordSpec.omits.length > 0 && ` [${chordSpec.omits.join(',')}]`}
        </p>
      </div>
    </div>
  );
}
