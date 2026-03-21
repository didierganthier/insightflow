"use client";

import { exportToCSV, exportToExcel } from "@/lib/exporter";
import { AnalysisResult, CrossAnalysisResult } from "@/lib/types";
import { Download, FileSpreadsheet, FileText } from "lucide-react";

interface ExportPanelProps {
  data: Record<string, string | number | null>[];
  fileName: string;
  analysisResults?: AnalysisResult[];
  crossResults?: CrossAnalysisResult[];
}

export default function ExportPanel({ data, fileName, analysisResults, crossResults }: ExportPanelProps) {
  const baseName = fileName.replace(/\.[^.]+$/, "") + "_insightflow";
  const truncate = (s: string, max: number) =>
    s.length <= max ? s : s.slice(0, max) + "…";

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <div className="flex items-center gap-2 mb-2">
          <Download className="h-5 w-5 text-blue-500" />
          <h3 className="text-sm font-semibold text-gray-800">Exporter vos données</h3>
        </div>
        <p className="text-sm text-gray-500 mb-6">
          Téléchargez votre jeu de données nettoyé et transformé. L&apos;export inclut
          toutes les colonnes normalisées et les données prêtes à l&apos;analyse.
        </p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            onClick={() => exportToCSV(data, baseName, analysisResults, crossResults)}
            className="flex items-center gap-3 rounded-xl border-2 border-gray-200 bg-white p-5 text-left transition-all hover:border-green-400 hover:shadow-md"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-100">
              <FileText className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-800">Exporter en CSV</p>
              <p className="text-xs text-gray-500">
                Fichier de valeurs séparées par des virgules
              </p>
            </div>
          </button>

          <button
            onClick={() => exportToExcel(data, baseName, analysisResults, crossResults)}
            className="flex items-center gap-3 rounded-xl border-2 border-gray-200 bg-white p-5 text-left transition-all hover:border-blue-400 hover:shadow-md"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100">
              <FileSpreadsheet className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-800">Exporter en Excel</p>
              <p className="text-xs text-gray-500">
                Classeur Microsoft Excel (.xlsx)
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* Data Summary */}
      <div className="rounded-xl border border-gray-200 bg-gray-50 p-5">
        <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-3">
          Résumé de l&apos;export
        </h4>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <p className="text-2xl font-bold text-gray-800">{data.length.toLocaleString()}</p>
            <p className="text-xs text-gray-500">Nombre de lignes</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-800">
              {Object.keys(data[0] || {}).length}
            </p>
            <p className="text-xs text-gray-500">Nombre de colonnes</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-800">{analysisResults?.length || 0}</p>
            <p className="text-xs text-gray-500">Résultats d&apos;analyse</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-800">{crossResults?.length || 0}</p>
            <p className="text-xs text-gray-500">Analyses croisées</p>
          </div>
        </div>
        {(!analysisResults?.length && !crossResults?.length) && (
          <p className="mt-3 text-xs text-amber-600">
            Aucun résultat d&apos;analyse à inclure. Lancez des analyses à l&apos;étape « Analyser » pour les inclure dans l&apos;export.
          </p>
        )}
      </div>

      {/* Preview */}
      <div>
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Aperçu de l&apos;export</h3>
        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <table className="text-xs table-fixed" style={{ minWidth: "100%" }}>
            <thead>
              <tr className="bg-gray-50">
                {Object.keys(data[0] || {})
                  .slice(0, 8)
                  .map((key) => (
                    <th key={key} className="px-3 py-2 text-left font-medium text-gray-600 max-w-[140px] truncate" title={key}>
                      {truncate(key, 20)}
                    </th>
                  ))}
                {Object.keys(data[0] || {}).length > 8 && (
                  <th className="px-3 py-2 text-left font-medium text-gray-400">
                    +{Object.keys(data[0] || {}).length - 8} more
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.slice(0, 5).map((row, i) => (
                <tr key={i} className="hover:bg-gray-50">
                  {Object.keys(data[0] || {})
                    .slice(0, 8)
                    .map((key) => (
                      <td key={key} className="px-3 py-2 text-gray-700 max-w-[140px] truncate" title={String(row[key] ?? "")}>
                        {String(row[key] ?? "")}
                      </td>
                    ))}
                  {Object.keys(data[0] || {}).length > 8 && (
                    <td className="px-3 py-2 text-gray-400">...</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
