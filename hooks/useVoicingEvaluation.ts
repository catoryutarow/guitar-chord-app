'use client';

import { useState, useEffect } from 'react';
import { EvaluationDataset, VoicingEvaluation, createEmptyDataset } from '@/lib/voicing/voicingEvaluation';

const STORAGE_KEY = 'voicing-evaluation-dataset';

export function useVoicingEvaluation() {
  const [dataset, setDataset] = useState<EvaluationDataset>(createEmptyDataset());
  const [isLoaded, setIsLoaded] = useState(false);

  // localStorageから読み込み
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as EvaluationDataset;
        setDataset(parsed);
      } catch (error) {
        console.error('Failed to parse evaluation dataset:', error);
      }
    }
    setIsLoaded(true);
  }, []);

  // localStorageに保存
  const saveDataset = (newDataset: EvaluationDataset) => {
    const updated = {
      ...newDataset,
      updatedAt: new Date().toISOString(),
    };
    setDataset(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  // 評価を追加または更新
  const addOrUpdateEvaluation = (evaluation: VoicingEvaluation) => {
    const existing = dataset.evaluations.findIndex(
      (e) => e.signature === evaluation.signature
    );

    const updatedEvaluation = {
      ...evaluation,
      evaluatedAt: new Date().toISOString(),
    };

    let newEvaluations: VoicingEvaluation[];
    if (existing >= 0) {
      // 既存の評価を更新
      newEvaluations = [...dataset.evaluations];
      newEvaluations[existing] = updatedEvaluation;
    } else {
      // 新規追加
      newEvaluations = [...dataset.evaluations, updatedEvaluation];
    }

    saveDataset({
      ...dataset,
      evaluations: newEvaluations,
    });
  };

  // 評価を削除
  const removeEvaluation = (signature: string) => {
    const newEvaluations = dataset.evaluations.filter(
      (e) => e.signature !== signature
    );
    saveDataset({
      ...dataset,
      evaluations: newEvaluations,
    });
  };

  // 評価をクリア
  const clearEvaluations = () => {
    const newDataset = createEmptyDataset();
    saveDataset(newDataset);
  };

  // データをエクスポート
  const exportData = () => {
    const json = JSON.stringify(dataset, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `voicing-evaluation-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // データをインポート
  const importData = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = e.target?.result as string;
        const imported = JSON.parse(json) as EvaluationDataset;
        saveDataset(imported);
      } catch (error) {
        console.error('Failed to import data:', error);
        alert('データのインポートに失敗しました。');
      }
    };
    reader.readAsText(file);
  };

  // 統計情報
  const stats = {
    total: dataset.evaluations.length,
    ok: dataset.evaluations.filter((e) => e.evaluation === 'ok').length,
    ng: dataset.evaluations.filter((e) => e.evaluation === 'ng').length,
    pending: dataset.evaluations.filter((e) => e.evaluation === null).length,
  };

  return {
    dataset,
    isLoaded,
    addOrUpdateEvaluation,
    removeEvaluation,
    clearEvaluations,
    exportData,
    importData,
    stats,
  };
}
