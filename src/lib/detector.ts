import { DatasetColumn, DatasetInfo } from "./types";

const DEMOGRAPHIC_KEYWORDS = [
  "gender", "sex", "age", "age_group", "agegroup", "age group",
  "location", "region", "district", "province", "country",
  "education", "marital", "status", "occupation", "income",
  // French — Activity Info patterns
  "sexe", "genre", "âge", "tranche", "tranche d'âge", "tranche_age",
  "localité", "commune", "territoire", "zone de santé", "zone_sante",
  "enquêteur", "enqueteur", "nom de l'enquêteur",
  "date de l'entretien", "date_entretien",
  "site", "village", "quartier", "groupement",
  "niveau d'éducation", "niveau_education",
  "état civil", "etat_civil", "statut matrimonial",
];

const COMMON_DELIMITERS = [",", ";", "|"];

function isNumeric(value: string): boolean {
  if (!value || value.trim() === "") return false;
  return !isNaN(Number(value.trim()));
}

function isDate(value: string): boolean {
  if (!value || value.trim() === "") return false;
  const datePatterns = [
    /^\d{4}-\d{2}-\d{2}$/,
    /^\d{2}\/\d{2}\/\d{4}$/,
    /^\d{2}-\d{2}-\d{4}$/,
  ];
  return datePatterns.some((p) => p.test(value.trim()));
}

function detectDelimiter(values: string[]): string | undefined {
  for (const delim of COMMON_DELIMITERS) {
    const multiCount = values.filter(
      (v) => v && typeof v === "string" && v.includes(delim) && v.split(delim).length > 1
    ).length;
    if (multiCount > values.length * 0.1) {
      return delim;
    }
  }
  return undefined;
}

function isDemographic(columnName: string): boolean {
  const lower = columnName.toLowerCase().trim();
  return DEMOGRAPHIC_KEYWORDS.some(
    (kw) => lower.includes(kw) || lower === kw
  );
}

export function detectColumnType(
  columnName: string,
  values: (string | number | null)[]
): DatasetColumn {
  const stringValues = values
    .map((v) => (v === null || v === undefined ? "" : String(v)))
    .filter((v) => v.trim() !== "");

  const nullCount = values.length - stringValues.length;
  const uniqueValues = [...new Set(stringValues)];
  const sampleValues = stringValues.slice(0, 5);

  // Check for multi-choice (comma/semicolon separated)
  const delimiter = detectDelimiter(stringValues);
  if (delimiter) {
    const allChoices = new Set<string>();
    stringValues.forEach((v) => {
      v.split(delimiter).forEach((part) => {
        const trimmed = part.trim();
        if (trimmed) allChoices.add(trimmed);
      });
    });
    return {
      name: columnName,
      type: "multi-choice",
      uniqueValues,
      sampleValues,
      nullCount,
      totalCount: values.length,
      isMultiChoice: true,
      delimiter,
      choices: [...allChoices].sort(),
    };
  }

  // Check if numeric
  const numericCount = stringValues.filter(isNumeric).length;
  if (numericCount > stringValues.length * 0.8) {
    return {
      name: columnName,
      type: "numeric",
      uniqueValues,
      sampleValues,
      nullCount,
      totalCount: values.length,
      isMultiChoice: false,
    };
  }

  // Check if date
  const dateCount = stringValues.filter(isDate).length;
  if (dateCount > stringValues.length * 0.5) {
    return {
      name: columnName,
      type: "date",
      uniqueValues,
      sampleValues,
      nullCount,
      totalCount: values.length,
      isMultiChoice: false,
    };
  }

  // Check if demographic
  if (isDemographic(columnName)) {
    return {
      name: columnName,
      type: "demographic",
      uniqueValues,
      sampleValues,
      nullCount,
      totalCount: values.length,
      isMultiChoice: false,
    };
  }

  // Default to text
  return {
    name: columnName,
    type: uniqueValues.length <= 20 ? "text" : "text",
    uniqueValues,
    sampleValues,
    nullCount,
    totalCount: values.length,
    isMultiChoice: false,
  };
}

export function analyzeDataset(
  data: Record<string, string | number | null>[],
  fileName: string
): DatasetInfo {
  if (!data.length) {
    return {
      fileName,
      rowCount: 0,
      columnCount: 0,
      columns: [],
      rawData: data,
    };
  }

  const columnNames = Object.keys(data[0]);
  const columns: DatasetColumn[] = columnNames.map((col) => {
    const values = data.map((row) => row[col] ?? null);
    return detectColumnType(col, values);
  });

  return {
    fileName,
    rowCount: data.length,
    columnCount: columnNames.length,
    columns,
    rawData: data,
  };
}
