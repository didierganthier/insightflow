"use client";

import { useState, useMemo } from "react";
import { AnalysisResult, CrossAnalysisResult, DatasetInfo } from "@/lib/types";
import {
  countValues,
  countNonEmpty,
  calculatePercentages,
  calculateAverage,
  crossAnalysis,
  generateQuickInsights,
  conditionalAverage,
  countWithConditions,
} from "@/lib/analytics";
import { BarChart3, PieChart, TrendingUp, ArrowDownUp, Users, Zap, BookOpen } from "lucide-react";

interface AnalyticsPanelProps {
  data: Record<string, string | number | null>[];
  dataset: DatasetInfo;
  onAnalysisResults?: (results: AnalysisResult[]) => void;
  onCrossResults?: (result: CrossAnalysisResult | null) => void;
}

const truncate = (s: string, max: number) =>
  s.length <= max ? s : s.slice(0, max) + "\u2026";

function findDemographicColumns(dataset: DatasetInfo) {
  const sexeCol = dataset.columns.find((c) => {
    const l = c.name.toLowerCase();
    return (l.includes("sexe") || l.includes("gender") || l.includes("sex")) &&
      c.uniqueValues.length <= 10;
  });
  const ageCol = dataset.columns.find((c) => {
    const l = c.name.toLowerCase();
    return (l.includes("tranche") || l.includes("age") || l.includes("âge")) &&
      c.uniqueValues.length <= 20;
  });
  return { sexeCol, ageCol };
}

export default function AnalyticsPanel({ data, dataset, onAnalysisResults, onCrossResults }: AnalyticsPanelProps) {
  const [selectedColumn, setSelectedColumn] = useState<string>("");
  const [groupByColumn, setGroupByColumn] = useState<string>("");
  const [analyzeColumn, setAnalyzeColumn] = useState<string>("");
  const [crossMetric, setCrossMetric] = useState<"count" | "percentage" | "average">("percentage");
  const [analysisResults, setAnalysisResults] = useState<AnalysisResult[]>([]);
  const [crossResults, setCrossResults] = useState<CrossAnalysisResult | null>(null);
  const [showFormulas, setShowFormulas] = useState(false);

  const [nbsiConditions, setNbsiConditions] = useState<{ column: string; value: string }[]>([
    { column: "", value: "" },
  ]);

  const [moysiAvgCol, setMoysiAvgCol] = useState("");
  const [moysiCondCol, setMoysiCondCol] = useState("");
  const [moysiCondVal, setMoysiCondVal] = useState("");

  const allColumns = Object.keys(data[0] || {});
  const { sexeCol, ageCol } = useMemo(() => findDemographicColumns(dataset), [dataset]);

  const categoricalColumns = allColumns.filter((col) => {
    const dcol = dataset.columns.find((c) => c.name === col);
    return dcol && (dcol.type === "text" || dcol.type === "demographic");
  });
  const numericColumns = allColumns.filter((col) => {
    const dcol = dataset.columns.find((c) => c.name === col);
    return dcol && dcol.type === "numeric";
  });

  const getUniqueVals = (col: string) => {
    const dcol = dataset.columns.find((c) => c.name === col);
    return dcol?.uniqueValues ?? [];
  };

  const handleQuickInsights = () => {
    const insights = generateQuickInsights(data, dataset);
    setAnalysisResults(insights);
    setCrossResults(null);
    onAnalysisResults?.(insights);
    onCrossResults?.(null);
  };

  const handleColumnAnalysis = () => {
    if (!selectedColumn) return;
    const dcol = dataset.columns.find((c) => c.name === selectedColumn);
    const results: AnalysisResult[] = [];

    results.push(countValues(data, selectedColumn));
    results.push(countNonEmpty(data, selectedColumn));
    results.push(calculatePercentages(data, selectedColumn));

    if (dcol?.type === "numeric") {
      results.push(calculateAverage(data, selectedColumn));
    }

    setAnalysisResults(results);
    setCrossResults(null);
    onAnalysisResults?.(results);
    onCrossResults?.(null);
  };

  const handleCrossAnalysis = () => {
    if (!groupByColumn || !analyzeColumn) return;
    const result = crossAnalysis(data, groupByColumn, analyzeColumn, crossMetric);
    setCrossResults(result);
    setAnalysisResults([]);
    onCrossResults?.(result);
    onAnalysisResults?.([]);
  };

  const handleQuickBreakdown = (demoCol: string) => {
    const results: AnalysisResult[] = [];
    results.push(calculatePercentages(data, demoCol));
    setAnalysisResults(results);
    onAnalysisResults?.(results);
    const first = dataset.columns.find(
      (c) => c.name !== demoCol && (c.type === "text" || c.isMultiChoice) && c.uniqueValues.length <= 20
    );
    if (first) {
      const cr = crossAnalysis(data, demoCol, first.name, "percentage");
      setCrossResults(cr);
      onCrossResults?.(cr);
    }
  };

  const handleNbsiEns = () => {
    const validConditions = nbsiConditions.filter((c) => c.column && c.value);
    if (validConditions.length === 0) return;
    const result = countWithConditions(data, validConditions);
    setAnalysisResults([result]);
    setCrossResults(null);
    onAnalysisResults?.([result]);
    onCrossResults?.(null);
  };

  const handleMoyenneSi = () => {
    if (!moysiAvgCol || !moysiCondCol || !moysiCondVal) return;
    const result = conditionalAverage(data, moysiAvgCol, moysiCondCol, moysiCondVal);
    setAnalysisResults([result]);
    setCrossResults(null);
    onAnalysisResults?.([result]);
    onCrossResults?.(null);
  };

  return (
    <div className="space-y-6">
      {/* Quick Demographic Shortcuts */}
      {(sexeCol || ageCol) && (
        <div className="rounded-xl border-2 border-blue-200 bg-blue-50 p-5">
          <div className="flex items-center gap-2 mb-3">
            <Users className="h-5 w-5 text-blue-600" />
            <h3 className="text-sm font-semibold text-blue-800">
              Analyse rapide par démographie
            </h3>
          </div>
          <p className="text-xs text-blue-600 mb-4">
            Croiser automatiquement vos données par sexe ou tranche d&apos;âge.
          </p>
          <div className="flex flex-wrap gap-3">
            {sexeCol && (
              <button
                onClick={() => handleQuickBreakdown(sexeCol.name)}
                className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
              >
                <Users className="h-4 w-4" />
                Analyse par Sexe
              </button>
            )}
            {ageCol && (
              <button
                onClick={() => handleQuickBreakdown(ageCol.name)}
                className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors"
              >
                <BarChart3 className="h-4 w-4" />
                Analyse par Tranche d&apos;âge
              </button>
            )}
            {sexeCol && ageCol && (
              <button
                onClick={() => {
                  const cr = crossAnalysis(data, sexeCol.name, ageCol.name, "count");
                  const ar = [
                    calculatePercentages(data, sexeCol.name),
                    calculatePercentages(data, ageCol.name),
                  ];
                  setCrossResults(cr);
                  setAnalysisResults(ar);
                  onCrossResults?.(cr);
                  onAnalysisResults?.(ar);
                }}
                className="flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 transition-colors"
              >
                <ArrowDownUp className="h-4 w-4" />
                Sexe × Tranche d&apos;âge
              </button>
            )}
          </div>
        </div>
      )}

      {/* Formula Reference */}
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <button
          onClick={() => setShowFormulas(!showFormulas)}
          className="flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-blue-600 transition-colors w-full text-left"
        >
          <BookOpen className="h-4 w-4" />
          Référence des formules Excel
          <span className="text-xs text-gray-400 ml-auto">{showFormulas ? "\u25b2 Masquer" : "\u25bc Afficher"}</span>
        </button>
        {showFormulas && (
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
            {[
              { formula: "NB.SI", excel: "COUNTIF", desc: "Décompte de valeurs selon un critère" },
              { formula: "NB.SI.ENS", excel: "COUNTIFS", desc: "Décompte avec plusieurs critères" },
              { formula: "NBVAL", excel: "COUNTA", desc: "Nombre de cellules non vides" },
              { formula: "MOYENNE", excel: "AVERAGE", desc: "Moyenne arithmétique" },
              { formula: "MOYENNE.SI", excel: "AVERAGEIF", desc: "Moyenne conditionnelle" },
            ].map((f) => (
              <div key={f.formula} className="flex items-start gap-2 rounded-lg bg-gray-50 p-3">
                <code className="font-mono text-blue-700 font-semibold whitespace-nowrap">{f.formula}</code>
                <div>
                  <p className="text-gray-700">{f.desc}</p>
                  <p className="text-gray-400">Excel EN : {f.excel}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Apercu rapide */}
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-amber-500" />
            <h3 className="text-sm font-semibold text-gray-800">Aperçu rapide</h3>
          </div>
          <button
            onClick={handleQuickInsights}
            className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-medium text-white hover:bg-amber-600 transition-colors"
          >
            Générer les insights
          </button>
        </div>
        <p className="text-xs text-gray-500">
          Analyse automatique de toutes les colonnes démographiques et catégorielles.
        </p>
      </div>

      {/* NB.SI / NBVAL */}
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="h-5 w-5 text-green-500" />
          <h3 className="text-sm font-semibold text-gray-800">NB.SI / NBVAL — Analyse par colonne</h3>
        </div>
        <div className="flex gap-3 items-end">
          <div className="flex-1">
            <label className="block text-xs font-medium text-gray-600 mb-1">Colonne</label>
            <select
              value={selectedColumn}
              onChange={(e) => setSelectedColumn(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            >
              <option value="">Choisir une colonne…</option>
              {allColumns.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={handleColumnAnalysis}
            disabled={!selectedColumn}
            className="rounded-lg bg-green-600 px-4 py-2 text-xs font-medium text-white hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Analyser
          </button>
        </div>
      </div>

      {/* NB.SI.ENS */}
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="h-5 w-5 text-teal-500" />
          <h3 className="text-sm font-semibold text-gray-800">NB.SI.ENS — Décompte multi-critères</h3>
        </div>
        <div className="space-y-3">
          {nbsiConditions.map((cond, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-end">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Colonne {i + 1}
                </label>
                <select
                  value={cond.column}
                  onChange={(e) => {
                    const next = [...nbsiConditions];
                    next[i] = { ...next[i], column: e.target.value, value: "" };
                    setNbsiConditions(next);
                  }}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700"
                >
                  <option value="">Colonne…</option>
                  {allColumns.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Valeur</label>
                <select
                  value={cond.value}
                  onChange={(e) => {
                    const next = [...nbsiConditions];
                    next[i] = { ...next[i], value: e.target.value };
                    setNbsiConditions(next);
                  }}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700"
                >
                  <option value="">Valeur…</option>
                  {cond.column &&
                    getUniqueVals(cond.column).map((v) => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                </select>
              </div>
              {i > 0 && (
                <button
                  onClick={() => setNbsiConditions(nbsiConditions.filter((_, j) => j !== i))}
                  className="rounded-lg border border-gray-300 px-3 py-2 text-xs text-red-500 hover:bg-red-50"
                >
                  ×
                </button>
              )}
            </div>
          ))}
          <div className="flex gap-2">
            <button
              onClick={() => setNbsiConditions([...nbsiConditions, { column: "", value: "" }])}
              className="text-xs text-blue-600 hover:text-blue-800 font-medium"
            >
              + Ajouter un critère
            </button>
          </div>
          <button
            onClick={handleNbsiEns}
            disabled={!nbsiConditions.some((c) => c.column && c.value)}
            className="rounded-lg bg-teal-600 px-4 py-2 text-xs font-medium text-white hover:bg-teal-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Calculer NB.SI.ENS
          </button>
        </div>
      </div>

      {/* MOYENNE.SI */}
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="h-5 w-5 text-orange-500" />
          <h3 className="text-sm font-semibold text-gray-800">MOYENNE.SI — Moyenne conditionnelle</h3>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 items-end">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Moyenne de</label>
            <select
              value={moysiAvgCol}
              onChange={(e) => setMoysiAvgCol(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700"
            >
              <option value="">Colonne numérique…</option>
              {numericColumns.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Si colonne</label>
            <select
              value={moysiCondCol}
              onChange={(e) => {
                setMoysiCondCol(e.target.value);
                setMoysiCondVal("");
              }}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700"
            >
              <option value="">Condition…</option>
              {allColumns.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <label className="block text-xs font-medium text-gray-600 mb-1">= Valeur</label>
              <select
                value={moysiCondVal}
                onChange={(e) => setMoysiCondVal(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700"
              >
                <option value="">Valeur…</option>
                {moysiCondCol &&
                  getUniqueVals(moysiCondCol).map((v) => (
                    <option key={v} value={v}>{v}</option>
                  ))}
              </select>
            </div>
            <button
              onClick={handleMoyenneSi}
              disabled={!moysiAvgCol || !moysiCondCol || !moysiCondVal}
              className="rounded-lg bg-orange-600 px-4 py-2 text-xs font-medium text-white hover:bg-orange-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Calculer
            </button>
          </div>
        </div>
      </div>

      {/* Analyse croisee */}
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex items-center gap-2 mb-4">
          <ArrowDownUp className="h-5 w-5 text-purple-500" />
          <h3 className="text-sm font-semibold text-gray-800">Analyse croisée</h3>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 items-end">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Grouper par</label>
            <select
              value={groupByColumn}
              onChange={(e) => setGroupByColumn(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            >
              <option value="">Colonne…</option>
              {[...categoricalColumns, ...numericColumns.filter((c) => {
                const dc = dataset.columns.find((cc) => cc.name === c);
                return dc && dc.uniqueValues.length <= 20;
              })].map((col) => (
                <option key={col} value={col}>{col}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Analyser</label>
            <select
              value={analyzeColumn}
              onChange={(e) => setAnalyzeColumn(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            >
              <option value="">Colonne…</option>
              {allColumns.map((col) => (
                <option key={col} value={col}>{col}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <label className="block text-xs font-medium text-gray-600 mb-1">Métrique</label>
              <select
                value={crossMetric}
                onChange={(e) => setCrossMetric(e.target.value as "count" | "percentage" | "average")}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              >
                <option value="percentage">Pourcentage</option>
                <option value="count">Décompte</option>
                <option value="average">Moyenne</option>
              </select>
            </div>
            <button
              onClick={handleCrossAnalysis}
              disabled={!groupByColumn || !analyzeColumn}
              className="rounded-lg bg-purple-600 px-4 py-2 text-xs font-medium text-white hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Lancer
            </button>
          </div>
        </div>
      </div>

      {/* Results */}
      {analysisResults.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-gray-700">Résultats</h3>
          {analysisResults.map((result, idx) => (
            <ResultCard key={`${result.column}-${result.type}-${idx}`} result={result} />
          ))}
        </div>
      )}

      {crossResults && (
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-gray-700">Résultats de l&apos;analyse croisée</h3>
          <CrossResultCard result={crossResults} />
        </div>
      )}
    </div>
  );
}

function ResultCard({ result }: { result: AnalysisResult }) {
  const maxValue = Math.max(...result.data.map((d) => d.value), 1);

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex items-center gap-2 mb-4">
        {result.type === "count" && <BarChart3 className="h-4 w-4 text-blue-500" />}
        {result.type === "percentage" && <PieChart className="h-4 w-4 text-green-500" />}
        {result.type === "average" && <TrendingUp className="h-4 w-4 text-orange-500" />}
        <h4 className="text-sm font-semibold text-gray-800 truncate" title={result.label}>
          {truncate(result.label, 80)}
        </h4>
      </div>
      <div className="space-y-2">
        {result.data.slice(0, 20).map((item) => (
          <div key={item.category} className="flex items-center gap-3">
            <span className="w-44 text-xs text-gray-600 truncate flex-shrink-0" title={item.category}>
              {truncate(item.category, 35)}
            </span>
            <div className="flex-1 h-5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 rounded-full transition-all"
                style={{ width: `${(item.value / maxValue) * 100}%` }}
              />
            </div>
            <span className="w-16 text-right text-xs font-medium text-gray-700">
              {result.type === "percentage" ? `${item.value}%` : item.value.toLocaleString()}
            </span>
          </div>
        ))}
        {result.data.length > 20 && (
          <p className="text-xs text-gray-400">Top 20 sur {result.data.length} valeurs</p>
        )}
      </div>
    </div>
  );
}

function CrossResultCard({ result }: { result: CrossAnalysisResult }) {
  const groups = [...new Set(result.data.map((d) => d.group))];
  const categories = [...new Set(result.data.map((d) => d.category))];

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <h4 className="text-sm font-semibold text-gray-800 mb-4 truncate" title={result.label}>
        {truncate(result.label, 80)}
      </h4>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-gray-50">
              <th className="px-3 py-2 text-left font-medium text-gray-600 max-w-[120px] truncate" title={result.groupBy}>
                {truncate(result.groupBy, 20)}
              </th>
              {categories.slice(0, 10).map((cat) => (
                <th key={cat} className="px-3 py-2 text-right font-medium text-gray-600 max-w-[100px] truncate" title={cat}>
                  {truncate(cat, 15)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {groups.map((group) => (
              <tr key={group} className="hover:bg-gray-50">
                <td className="px-3 py-2 font-medium text-gray-800">{truncate(group, 20)}</td>
                {categories.slice(0, 10).map((cat) => {
                  const entry = result.data.find(
                    (d) => d.group === group && d.category === cat
                  );
                  return (
                    <td key={cat} className="px-3 py-2 text-right text-gray-700">
                      {entry ? entry.value.toLocaleString() : "\u2014"}
                      {entry && result.label.includes("Répartition") ? "%" : ""}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
