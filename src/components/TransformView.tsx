"use client";

import { useState } from "react";
import { NormalizedData } from "@/lib/types";
import { ArrowRight, CheckCircle2, Columns, ChevronDown, ChevronUp } from "lucide-react";

interface TransformViewProps {
  transformations: NormalizedData[];
  normalizedData: Record<string, string | number | null>[];
}

function truncate(str: string, max: number): string {
  if (str.length <= max) return str;
  return str.slice(0, max) + "…";
}

/** Extract just the choice part from "LongQuestion_Choice" */
function shortColName(fullName: string, originalCol: string): string {
  if (fullName.startsWith(originalCol + "_")) {
    return fullName.slice(originalCol.length + 1);
  }
  return fullName;
}

export default function TransformView({ transformations, normalizedData }: TransformViewProps) {
  if (transformations.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white px-6 py-10 text-center">
        <p className="text-gray-500">Aucune colonne à choix multiples à transformer.</p>
        <p className="mt-1 text-sm text-gray-400">
          Vos données sont déjà dans un format propre. Passez à l&apos;analyse.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-green-50 border border-green-200 px-5 py-4">
        <div className="flex items-center gap-2 mb-1">
          <CheckCircle2 className="h-5 w-5 text-green-600" />
          <h3 className="text-sm font-semibold text-green-800">
            Transformation terminée
          </h3>
        </div>
        <p className="text-sm text-green-700">
          {transformations.length} colonne(s) à choix multiples ont été séparées en indicateurs binaires.
          Vos données ont maintenant {Object.keys(normalizedData[0] || {}).length} colonnes.
        </p>
      </div>

      {transformations.map((t) => (
        <TransformCard
          key={t.originalColumn}
          transformation={t}
          normalizedData={normalizedData}
        />
      ))}

      {/* Preview Table */}
      <div>
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Aperçu des données transformées</h3>
        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <table className="text-xs table-fixed" style={{ minWidth: "100%" }}>
            <thead>
              <tr className="bg-gray-50">
                {Object.keys(normalizedData[0] || {})
                  .slice(0, 10)
                  .map((key) => (
                    <th
                      key={key}
                      className="px-3 py-2 text-left font-medium text-gray-600 max-w-[160px] truncate"
                      title={key}
                    >
                      {truncate(key, 25)}
                    </th>
                  ))}
                {Object.keys(normalizedData[0] || {}).length > 10 && (
                  <th className="px-3 py-2 text-left font-medium text-gray-400 w-16">...</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {normalizedData.slice(0, 5).map((row, i) => (
                <tr key={i} className="hover:bg-gray-50">
                  {Object.keys(normalizedData[0] || {})
                    .slice(0, 10)
                    .map((key) => (
                      <td key={key} className="px-3 py-2 text-gray-700 max-w-[160px] truncate" title={String(row[key] ?? "")}>
                        {String(row[key] ?? "")}
                      </td>
                    ))}
                  {Object.keys(normalizedData[0] || {}).length > 10 && (
                    <td className="px-3 py-2 text-gray-400">...</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-gray-400">
          Affichage des 5 premières lignes et 10 colonnes sur {normalizedData.length} lignes au total
        </p>
      </div>
    </div>
  );
}

function TransformCard({
  transformation: t,
  normalizedData,
}: {
  transformation: NormalizedData;
  normalizedData: Record<string, string | number | null>[];
}) {
  const [expanded, setExpanded] = useState(false);
  const INITIAL_SHOW = 5;
  const visibleCols = expanded ? t.newColumns : t.newColumns.slice(0, INITIAL_SHOW);

  return (
    <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
      {/* Header with truncated column name */}
      <div className="border-b border-gray-100 px-5 py-4">
        <div className="flex items-start gap-3">
          <Columns className="h-5 w-5 text-purple-500 flex-shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <h4
              className="text-sm font-semibold text-gray-800 truncate"
              title={t.originalColumn}
            >
              {truncate(t.originalColumn, 80)}
            </h4>
            <p className="text-xs text-gray-500">
            Split en {t.newColumns.length} colonnes binaires
            </p>
          </div>
        </div>
      </div>

      {/* Before / After */}
      <div className="px-5 py-4">
        <div className="grid grid-cols-[1fr_auto_1fr] gap-3 items-start">
          {/* Before */}
          <div className="min-w-0">
            <p className="text-xs font-medium text-gray-500 uppercase mb-2">Avant</p>
            <div className="rounded-lg bg-red-50 border border-red-100 p-3">
              <code className="text-xs text-gray-700 break-words line-clamp-3">
                {normalizedData.length > 0
                  ? String(normalizedData[0][t.originalColumn] || "—")
                  : "—"}
              </code>
            </div>
          </div>

          <ArrowRight className="mt-8 h-5 w-5 flex-shrink-0 text-gray-300" />

          {/* After */}
          <div className="min-w-0">
            <p className="text-xs font-medium text-gray-500 uppercase mb-2">Après</p>
            <div className="rounded-lg bg-green-50 border border-green-100 p-3 space-y-1.5">
              {visibleCols.map((col) => (
                <div key={col} className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className="text-gray-600 truncate min-w-0"
                    title={col}
                  >
                    {shortColName(col, t.originalColumn)}
                  </span>
                  <span className="font-mono text-gray-800 flex-shrink-0 bg-white rounded px-1.5 py-0.5">
                    {normalizedData.length > 0 ? String(normalizedData[0][col] ?? 0) : "0"}
                  </span>
                </div>
              ))}
              {t.newColumns.length > INITIAL_SHOW && (
                <button
                  onClick={() => setExpanded(!expanded)}
                  className="flex items-center gap-1 text-xs text-purple-600 hover:text-purple-800 font-medium mt-1"
                >
                  {expanded ? (
                    <>
                      <ChevronUp className="h-3 w-3" />
                      Voir moins
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-3 w-3" />
                      Voir {t.newColumns.length - INITIAL_SHOW} de plus
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
