import { AnalysisResult, CrossAnalysisResult, DatasetInfo } from "./types";

// ── NB.SI (COUNTIF) ──────────────────────────────────────────────
export function countValues(
  data: Record<string, string | number | null>[],
  column: string
): AnalysisResult {
  const counts: Record<string, number> = {};
  data.forEach((row) => {
    const val = row[column];
    const key = val === null || val === undefined || String(val).trim() === "" ? "(vide)" : String(val);
    counts[key] = (counts[key] || 0) + 1;
  });

  return {
    column,
    type: "count",
    label: `NB.SI — Décompte de « ${column} »`,
    data: Object.entries(counts)
      .map(([category, value]) => ({ category, value }))
      .sort((a, b) => b.value - a.value),
  };
}

// ── NBVAL (COUNTA) — non-empty count ─────────────────────────────
export function countNonEmpty(
  data: Record<string, string | number | null>[],
  column: string
): AnalysisResult {
  const filled = data.filter((row) => {
    const v = row[column];
    return v !== null && v !== undefined && String(v).trim() !== "";
  }).length;

  return {
    column,
    type: "count",
    label: `NBVAL — Valeurs non vides de « ${column} »`,
    data: [
      { category: "Non vide", value: filled },
      { category: "Vide", value: data.length - filled },
    ],
  };
}

// ── Pourcentages ─────────────────────────────────────────────────
export function calculatePercentages(
  data: Record<string, string | number | null>[],
  column: string
): AnalysisResult {
  const counts = countValues(data, column);
  const total = data.length;

  return {
    column,
    type: "percentage",
    label: `Répartition de « ${column} » (%)`,
    data: counts.data.map(({ category, value }) => ({
      category,
      value: total > 0 ? Math.round((value / total) * 10000) / 100 : 0,
    })),
  };
}

// ── MOYENNE (AVERAGE) ────────────────────────────────────────────
export function calculateAverage(
  data: Record<string, string | number | null>[],
  column: string
): AnalysisResult {
  const numericValues = data
    .map((row) => row[column])
    .filter((v) => v !== null && v !== undefined && !isNaN(Number(v)))
    .map(Number);

  const avg =
    numericValues.length > 0
      ? Math.round((numericValues.reduce((a, b) => a + b, 0) / numericValues.length) * 100) / 100
      : 0;

  return {
    column,
    type: "average",
    label: `MOYENNE — Moyenne de « ${column} »`,
    data: [{ category: "Moyenne", value: avg }],
  };
}

// ── NB.SI.ENS (COUNTIFS) — multi-criteria count ──────────────────
export function countWithConditions(
  data: Record<string, string | number | null>[],
  conditions: { column: string; value: string }[]
): AnalysisResult {
  const filtered = data.filter((row) =>
    conditions.every((cond) => {
      const val = row[cond.column];
      return val !== null && val !== undefined && String(val).trim() === cond.value;
    })
  );

  const label = conditions.map((c) => `${c.column}="${c.value}"`).join(" ET ");

  return {
    column: conditions[0]?.column ?? "",
    type: "count",
    label: `NB.SI.ENS — Nombre où ${label}`,
    data: [
      { category: "Correspondances", value: filtered.length },
      { category: "Total", value: data.length },
    ],
  };
}

// ── MOYENNE.SI (AVERAGEIF) — conditional average ─────────────────
export function conditionalAverage(
  data: Record<string, string | number | null>[],
  averageColumn: string,
  conditionColumn: string,
  conditionValue: string
): AnalysisResult {
  const filtered = data.filter((row) => {
    const val = row[conditionColumn];
    return val !== null && val !== undefined && String(val).trim() === conditionValue;
  });

  const nums = filtered
    .map((row) => row[averageColumn])
    .filter((v) => v !== null && v !== undefined && !isNaN(Number(v)))
    .map(Number);

  const avg = nums.length > 0
    ? Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 100) / 100
    : 0;

  return {
    column: averageColumn,
    type: "average",
    label: `MOYENNE.SI — Moyenne de « ${averageColumn} » où ${conditionColumn}="${conditionValue}"`,
    data: [{ category: `Moyenne (n=${nums.length})`, value: avg }],
  };
}

export function crossAnalysis(
  data: Record<string, string | number | null>[],
  groupByColumn: string,
  analyzeColumn: string,
  metric: "count" | "percentage" | "average" = "percentage"
): CrossAnalysisResult {
  const groups: Record<string, Record<string, string | number | null>[]> = {};

  data.forEach((row) => {
    const groupVal = row[groupByColumn];
    const key = groupVal === null || groupVal === undefined || String(groupVal).trim() === ""
      ? "(empty)"
      : String(groupVal);
    if (!groups[key]) groups[key] = [];
    groups[key].push(row);
  });

  const results: { group: string; category: string; value: number }[] = [];

  for (const [group, groupRows] of Object.entries(groups)) {
    if (metric === "average") {
      const avg = calculateAverage(groupRows, analyzeColumn);
      avg.data.forEach((d) => {
        results.push({ group, category: d.category, value: d.value });
      });
    } else if (metric === "percentage") {
      const pcts = calculatePercentages(groupRows, analyzeColumn);
      pcts.data.forEach((d) => {
        results.push({ group, category: d.category, value: d.value });
      });
    } else {
      const counts = countValues(groupRows, analyzeColumn);
      counts.data.forEach((d) => {
        results.push({ group, category: d.category, value: d.value });
      });
    }
  }

  return {
    groupBy: groupByColumn,
    analyzeColumn,
    label: `${metric === "average" ? "Moyenne" : metric === "percentage" ? "Répartition" : "Décompte"} de « ${analyzeColumn} » par « ${groupByColumn} »`,
    data: results,
  };
}

export function generateQuickInsights(
  data: Record<string, string | number | null>[],
  dataset: DatasetInfo
): AnalysisResult[] {
  const insights: AnalysisResult[] = [];

  for (const col of dataset.columns) {
    if (col.type === "demographic" || col.type === "text") {
      if (col.uniqueValues.length <= 30 && col.uniqueValues.length > 0) {
        insights.push(calculatePercentages(data, col.name));
      }
    }
    if (col.type === "numeric") {
      insights.push(calculateAverage(data, col.name));
    }
  }

  // Add counts for binary indicator columns (from multi-choice normalization)
  const binaryColumns = Object.keys(data[0] || {}).filter((key) => {
    const values = data.map((r) => r[key]);
    return values.every((v) => v === 0 || v === 1 || v === "0" || v === "1");
  });

  if (binaryColumns.length > 0 && binaryColumns.length <= 50) {
    const binaryCounts = binaryColumns.map((col) => {
      const yesCount = data.filter((r) => Number(r[col]) === 1).length;
      return { category: col, value: Math.round((yesCount / data.length) * 10000) / 100 };
    });

    insights.push({
      column: "Résumé choix multiples",
      type: "percentage",
      label: "Taux de réponse par choix multiple (%)",
      data: binaryCounts.sort((a, b) => b.value - a.value),
    });
  }

  return insights;
}
