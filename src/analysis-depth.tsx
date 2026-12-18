import React, { useState } from 'react';
import { ANALYSIS_DEPTHS, DEFAULT_DEPTH } from './engine-model.mjs';

const key = 'chessdesk-analysis-depth';

function readDepth(): number {
  try {
    const saved = Number(localStorage.getItem(key));
    if (ANALYSIS_DEPTHS.includes(saved)) return saved;
  } catch {
    // Storage can be unavailable in a private browser.
  }
  return DEFAULT_DEPTH;
}

export function useAnalysisDepth() {
  const [depth, setDepth] = useState(readDepth);
  function change(next: number) {
    if (!ANALYSIS_DEPTHS.includes(next)) return;
    setDepth(next);
    try {
      localStorage.setItem(key, String(next));
    } catch {
      // Keep the selection for this view.
    }
  }
  return [depth, change] as const;
}

type Props = { depth: number; onChange: (value: number) => void; disabled?: boolean };
export function AnalysisDepth({ depth, onChange, disabled }: Props) {
  return (
    <label>
      Search depth
      <select
        aria-label="Search depth"
        value={depth}
        disabled={disabled}
        onChange={(e) => onChange(+e.target.value)}
      >
        {ANALYSIS_DEPTHS.map((d) => (
          <option key={d} value={d}>
            {d}
          </option>
        ))}
      </select>
    </label>
  );
}
