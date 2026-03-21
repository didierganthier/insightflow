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

/**
 * Detects columns encoded as 0/1 in datasets that also use Oui/Non,
 * and converts them for consistency.
 */
export function convertBinaryToOuiNon(
  dataset: DatasetInfo
): { convertedData: Record<string, string | number | null>[]; convertedColumns: string[] } {
  // Only apply if dataset already has columns using Oui/Non pattern
  const hasOuiNonPattern = dataset.columns.some((col) =>
    col.uniqueValues.some((v) => {
      const lower = v.toLowerCase();
      return lower === "oui" || lower === "non";
    })
  );

  if (!hasOuiNonPattern) {
    return { convertedData: dataset.rawData, convertedColumns: [] };
  }

  const convertedColumns: string[] = [];
  let resultData = dataset.rawData.map((row) => ({ ...row }));

  for (const col of dataset.columns) {
    if (col.isMultiChoice) continue;

    const nonEmpty = col.uniqueValues.filter((v) => v.trim() !== "");
    if (nonEmpty.length === 0 || nonEmpty.length > 2) continue;
    if (!nonEmpty.every((v) => v === "0" || v === "1")) continue;

    convertedColumns.push(col.name);
    resultData = resultData.map((row) => {
      const val = row[col.name];
      if (val === null || val === undefined || String(val).trim() === "") {
        return row;
      }
      return {
        ...row,
        [col.name]: String(val).trim() === "1" ? "Oui" : "Non",
      };
    });

    // Update column metadata
    col.type = "text";
    col.uniqueValues = ["Oui", "Non"];
    col.sampleValues = ["Oui", "Non"];
  }

  return { convertedData: resultData, convertedColumns };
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
