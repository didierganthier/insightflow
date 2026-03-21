import * as XLSX from "xlsx";
import { AnalysisResult, CrossAnalysisResult } from "./types";

function crossResultToRows(
  result: CrossAnalysisResult
): Record<string, string | number>[] {
  const groups = [...new Set(result.data.map((d) => d.group))];
  const categories = [...new Set(result.data.map((d) => d.category))];
  return groups.map((group) => {
    const row: Record<string, string | number> = { [result.groupBy]: group };
    for (const cat of categories) {
      const entry = result.data.find((d) => d.group === group && d.category === cat);
      row[cat] = entry ? entry.value : 0;
    }
    return row;
  });
}

function analysisResultToRows(
  result: AnalysisResult
): Record<string, string | number>[] {
  return result.data.map((d) => ({
    Catégorie: d.category,
    Valeur: d.value,
  }));
}

export function exportToCSV(
  data: Record<string, string | number | null>[],
  fileName: string,
  analysisResults?: AnalysisResult[],
  crossResults?: CrossAnalysisResult[],
): void {
  if (!data.length) return;

  const escapeCSV = (val: string | number | null | undefined) => {
    const str = val === null || val === undefined ? "" : String(val);
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headers = Object.keys(data[0]);
  const csvRows: string[] = [headers.map(escapeCSV).join(",")];

  data.forEach((row) => {
    csvRows.push(headers.map((h) => escapeCSV(row[h])).join(","));
  });

  // Append analysis results
  if (analysisResults && analysisResults.length > 0) {
    csvRows.push("");
    csvRows.push("--- Résultats d'analyse ---");
    for (const result of analysisResults) {
      csvRows.push("");
      csvRows.push(escapeCSV(result.label));
      csvRows.push("Catégorie,Valeur");
      for (const d of result.data) {
        csvRows.push(`${escapeCSV(d.category)},${d.value}`);
      }
    }
  }

  // Append cross-analysis results
  if (crossResults && crossResults.length > 0) {
    csvRows.push("");
    csvRows.push("--- Résultats de l'analyse croisée ---");
    for (const cr of crossResults) {
      csvRows.push("");
      csvRows.push(escapeCSV(cr.label));
      const rows = crossResultToRows(cr);
      if (rows.length > 0) {
        const crHeaders = Object.keys(rows[0]);
        csvRows.push(crHeaders.map(escapeCSV).join(","));
        for (const row of rows) {
          csvRows.push(crHeaders.map((h) => escapeCSV(row[h])).join(","));
        }
      }
    }
  }

  const csvContent = csvRows.join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  downloadBlob(blob, `${fileName}.csv`);
}

export function exportToExcel(
  data: Record<string, string | number | null>[],
  fileName: string,
  analysisResults?: AnalysisResult[],
  crossResults?: CrossAnalysisResult[],
): void {
  if (!data.length) return;

  const workbook = XLSX.utils.book_new();

  // Main data sheet
  const worksheet = XLSX.utils.json_to_sheet(data);
  XLSX.utils.book_append_sheet(workbook, worksheet, "Data");

  // Analysis results sheet
  if (analysisResults && analysisResults.length > 0) {
    const analysisRows: Record<string, string | number>[] = [];
    for (const result of analysisResults) {
      analysisRows.push({ Catégorie: result.label, Valeur: "" });
      for (const d of result.data) {
        analysisRows.push({ Catégorie: d.category, Valeur: d.value });
      }
      analysisRows.push({ Catégorie: "", Valeur: "" });
    }
    const analysisSheet = XLSX.utils.json_to_sheet(analysisRows);
    XLSX.utils.book_append_sheet(workbook, analysisSheet, "Analyses");
  }

  // Cross-analysis results sheet
  if (crossResults && crossResults.length > 0) {
    const sheetData: (string | number)[][] = [];
    for (const cr of crossResults) {
      sheetData.push([cr.label]);
      const rows = crossResultToRows(cr);
      if (rows.length > 0) {
        const headers = Object.keys(rows[0]);
        sheetData.push(headers);
        for (const row of rows) {
          sheetData.push(headers.map((h) => row[h]));
        }
      }
      sheetData.push([]);
    }
    const crossSheet = XLSX.utils.aoa_to_sheet(sheetData);
    XLSX.utils.book_append_sheet(workbook, crossSheet, "Analyses croisées");
  }

  const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
  const blob = new Blob([excelBuffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  downloadBlob(blob, `${fileName}.xlsx`);
}

function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
