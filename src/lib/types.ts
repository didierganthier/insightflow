export interface DatasetColumn {
  name: string;
  type: "text" | "numeric" | "multi-choice" | "demographic" | "date" | "unknown";
  uniqueValues: string[];
  sampleValues: string[];
  nullCount: number;
  totalCount: number;
  isMultiChoice: boolean;
  delimiter?: string;
  choices?: string[];
}

export interface DatasetInfo {
  fileName: string;
  rowCount: number;
  columnCount: number;
  columns: DatasetColumn[];
  rawData: Record<string, string | number | null>[];
}

export interface NormalizedData {
  data: Record<string, string | number | null>[];
  newColumns: string[];
  originalColumn: string;
}

export interface AnalysisResult {
  column: string;
  type: "count" | "percentage" | "average" | "cross-analysis";
  label: string;
  data: { category: string; value: number }[];
}

export interface CrossAnalysisResult {
  groupBy: string;
  analyzeColumn: string;
  label: string;
  data: { group: string; category: string; value: number }[];
}

export type Step = "upload" | "detect" | "transform" | "analyze" | "export";
