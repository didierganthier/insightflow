"use client";

import { DatasetInfo } from "@/lib/types";
import {
  Table,
  Hash,
  List,
  Users,
  Calendar,
  HelpCircle,
  CheckCircle,
  AlertTriangle,
} from "lucide-react";

interface DataDetectionProps {
  dataset: DatasetInfo;
}

const typeIcons: Record<string, React.ReactNode> = {
  text: <Table className="h-4 w-4 text-gray-500" />,
  numeric: <Hash className="h-4 w-4 text-blue-500" />,
  "multi-choice": <List className="h-4 w-4 text-purple-500" />,
  demographic: <Users className="h-4 w-4 text-green-500" />,
  date: <Calendar className="h-4 w-4 text-orange-500" />,
  unknown: <HelpCircle className="h-4 w-4 text-gray-400" />,
};

const typeColors: Record<string, string> = {
  text: "bg-gray-100 text-gray-700",
  numeric: "bg-blue-100 text-blue-700",
  "multi-choice": "bg-purple-100 text-purple-700",
  demographic: "bg-green-100 text-green-700",
  date: "bg-orange-100 text-orange-700",
  unknown: "bg-gray-100 text-gray-500",
};

export default function DataDetection({ dataset }: DataDetectionProps) {
  const multiChoiceCols = dataset.columns.filter((c) => c.isMultiChoice);
  const issues = dataset.columns.filter((c) => c.nullCount > c.totalCount * 0.3);

  const truncate = (s: string, max: number) =>
    s.length <= max ? s : s.slice(0, max) + "…";

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <SummaryCard label="Lignes" value={dataset.rowCount.toLocaleString()} />
        <SummaryCard label="Colonnes" value={dataset.columnCount.toString()} />
        <SummaryCard
          label="Choix multiples"
          value={multiChoiceCols.length.toString()}
          highlight={multiChoiceCols.length > 0}
        />
        <SummaryCard
          label="Problèmes"
          value={issues.length.toString()}
          warn={issues.length > 0}
        />
      </div>

      {/* Multi-choice detection alert */}
      {multiChoiceCols.length > 0 && (
        <div className="rounded-xl bg-purple-50 border border-purple-200 px-5 py-4">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle className="h-5 w-5 text-purple-600" />
            <h3 className="text-sm font-semibold text-purple-800">
              Colonnes à choix multiples détectées
            </h3>
          </div>
          <p className="text-sm text-purple-700 mb-3">
            {multiChoiceCols.length} colonne(s) avec des valeurs séparées par des virgules
            peuvent être normalisées automatiquement :
          </p>
          <div className="flex flex-wrap gap-2">
            {multiChoiceCols.map((col) => (
              <span
                key={col.name}
                className="inline-flex items-center gap-1 rounded-full bg-purple-200 px-3 py-1 text-xs font-medium text-purple-800 max-w-xs"
                title={col.name}
              >
                <List className="h-3 w-3 flex-shrink-0" />
                <span className="truncate">{truncate(col.name, 40)}</span>
                <span className="text-purple-500 flex-shrink-0">({col.choices?.length})</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Issues alert */}
      {issues.length > 0 && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-5 py-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            <h3 className="text-sm font-semibold text-amber-800">
              Problèmes potentiels détectés
            </h3>
          </div>
          <p className="text-sm text-amber-700">
            {issues.length} colonne(s) ont plus de 30% de valeurs vides :
          </p>
          <ul className="mt-2 text-sm text-amber-700 space-y-1">
            {issues.map((col) => (
              <li key={col.name}>
                • <span className="font-medium">{col.name}</span> —{" "}
                {Math.round((col.nullCount / col.totalCount) * 100)}% vide
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Column Details */}
      <div>
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Détails des colonnes</h3>
        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left">
                <th className="px-4 py-3 font-medium text-gray-600 w-[280px]">Colonne</th>
                <th className="px-4 py-3 font-medium text-gray-600 w-[100px]">Type</th>
                <th className="px-4 py-3 font-medium text-gray-600 w-[70px]">Uniques</th>
                <th className="px-4 py-3 font-medium text-gray-600 w-[70px]">Vides</th>
                <th className="px-4 py-3 font-medium text-gray-600">Exemples</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {dataset.columns.map((col) => (
                <tr key={col.name} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-800 max-w-[280px]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="flex-shrink-0">{typeIcons[col.type]}</span>
                      <span className="truncate" title={col.name}>
                        {truncate(col.name, 45)}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${typeColors[col.type]}`}
                    >
                      {col.type}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{col.uniqueValues.length}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {col.nullCount > 0 ? (
                      <span className="text-amber-600">{col.nullCount}</span>
                    ) : (
                      <span className="text-green-600">0</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-500 max-w-xs truncate">
                    {col.sampleValues.slice(0, 3).join(", ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  highlight,
  warn,
}: {
  label: string;
  value: string;
  highlight?: boolean;
  warn?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border px-4 py-3 ${
        highlight
          ? "border-purple-200 bg-purple-50"
          : warn
          ? "border-amber-200 bg-amber-50"
          : "border-gray-200 bg-white"
      }`}
    >
      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</p>
      <p
        className={`mt-1 text-2xl font-bold ${
          highlight ? "text-purple-700" : warn ? "text-amber-700" : "text-gray-800"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
