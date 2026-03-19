import { DatasetInfo, NormalizedData } from "./types";

export function normalizeMultiChoice(
  dataset: DatasetInfo
): { normalizedData: Record<string, string | number | null>[]; transformations: NormalizedData[] } {
  const multiChoiceColumns = dataset.columns.filter((c) => c.isMultiChoice);

  if (multiChoiceColumns.length === 0) {
    return { normalizedData: dataset.rawData, transformations: [] };
  }

  const transformations: NormalizedData[] = [];
  let resultData = dataset.rawData.map((row) => ({ ...row }));

  for (const col of multiChoiceColumns) {
    const delimiter = col.delimiter || ",";
    const choices = col.choices || [];
    const newColumns: string[] = [];

    // Create binary indicator columns for each choice
    for (const choice of choices) {
      const newColName = `${col.name}_${choice}`;
      newColumns.push(newColName);

      resultData = resultData.map((row) => {
        const cellValue = row[col.name];
        const cellStr = cellValue === null || cellValue === undefined ? "" : String(cellValue);
        const parts = cellStr.split(delimiter).map((p) => p.trim());
        return {
          ...row,
          [newColName]: parts.includes(choice) ? 1 : 0,
        };
      });
    }

    transformations.push({
      data: resultData,
      newColumns,
      originalColumn: col.name,
    });
  }

  return { normalizedData: resultData, transformations };
}

export function generateAnalysisReadyData(
  data: Record<string, string | number | null>[],
  dataset: DatasetInfo
): Record<string, string | number | null>[] {
  // Remove original multi-choice columns that have been normalized
  const multiChoiceCols = dataset.columns
    .filter((c) => c.isMultiChoice)
    .map((c) => c.name);

  return data.map((row) => {
    const newRow: Record<string, string | number | null> = {};
    for (const [key, value] of Object.entries(row)) {
      if (!multiChoiceCols.includes(key)) {
        newRow[key] = value;
      }
    }
    // Add back the binary indicator columns (already present)
    for (const [key, value] of Object.entries(row)) {
      if (!(key in newRow)) {
        newRow[key] = value;
      }
    }
    return newRow;
  });
}
