import { ColumnStats } from '../types';

type Row = Record<string, any>;
export interface ClassifierResult {
  accuracy: number;
  baseline: number;
  bestColumn: string;
  importance: { column: string; score: number }[];
}

const MIN_ROWS = 10;
const isMissing = (v: any) => v === null || v === undefined || v === '';

const majority = (labels: string[]): string => {
  const counts = new Map<string, number>();
  labels.forEach(l => counts.set(l, (counts.get(l) || 0) + 1));
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
};

// Learns one rule per value (or per quartile, for numeric columns): predict its most common class.
const trainRule = (rows: Row[], col: ColumnStats, target: string) => {
  let cuts: number[] = [];
  if (col.type === 'numeric') {
    const nums = rows.map(r => parseFloat(r[col.name])).filter(v => !isNaN(v)).sort((a, b) => a - b);
    cuts = [0.25, 0.5, 0.75].map(q => nums[Math.floor(q * (nums.length - 1))]);
  }
  const bucket = (row: Row): string => {
    const v = row[col.name];
    if (isMissing(v)) return 'missing';
    if (col.type !== 'numeric') return `value:${v}`;
    const n = parseFloat(v);
    return isNaN(n) ? 'missing' : `bin:${cuts.filter(c => n > c).length}`;
  };
  const groups = new Map<string, string[]>();
  rows.forEach(r => {
    const b = bucket(r);
    groups.set(b, [...(groups.get(b) || []), String(r[target])]);
  });
  const fallback = majority(rows.map(r => String(r[target])));
  const rules = new Map([...groups].map(([b, labels]) => [b, majority(labels)] as [string, string]));
  return (row: Row) => rules.get(bucket(row)) ?? fallback;
};

const accuracyOf = (predict: (r: Row) => string, rows: Row[], target: string) =>
  rows.filter(r => predict(r) === String(r[target])).length / rows.length;

// Picks the best single column using the training rows only, then scores it on rows it has not seen.
export const evaluateClassifier = (
  data: Row[], columns: ColumnStats[], target: string
): ClassifierResult | undefined => {
  const rows = data.filter(r => !isMissing(r[target]));
  const predictors = columns.filter(c => c.name !== target);
  if (rows.length < MIN_ROWS || predictors.length === 0) return undefined;

  const test = rows.filter((_, i) => i % 5 === 4);
  const train = rows.filter((_, i) => i % 5 !== 4);
  const folds = [0, 1, 2, 3];

  const crossValidate = (fit: (r: Row[]) => (row: Row) => string) =>
    folds.reduce((sum, f) => {
      const predict = fit(train.filter((_, i) => i % 4 !== f));
      return sum + accuracyOf(predict, train.filter((_, i) => i % 4 === f), target);
    }, 0) / folds.length;

  const fitBaseline = (r: Row[]) => {
    const label = majority(r.map(x => String(x[target])));
    return () => label;
  };
  const trainBaseline = crossValidate(fitBaseline);

  const ranked = predictors
    .map(col => ({ col, cv: crossValidate(r => trainRule(r, col, target)) }))
    .sort((a, b) => b.cv - a.cv);

  return {
    accuracy: accuracyOf(trainRule(train, ranked[0].col, target), test, target),
    baseline: accuracyOf(fitBaseline(train), test, target),
    bestColumn: ranked[0].col.name,
    // Share of the baseline's errors that each column removes.
    importance: ranked.map(({ col, cv }) => ({
      column: col.name,
      score: trainBaseline < 1 ? Math.max(0, (cv - trainBaseline) / (1 - trainBaseline)) : 0
    }))
  };
};
