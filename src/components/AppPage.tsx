"use client";

import { useState, useCallback } from "react";
import { DatasetInfo, NormalizedData, AnalysisResult, CrossAnalysisResult, Step } from "@/lib/types";
import { parseFile } from "@/lib/parser";
import { analyzeDataset } from "@/lib/detector";
import { normalizeMultiChoice, convertBinaryToOuiNon } from "@/lib/transformer";
import FileUpload from "@/components/FileUpload";
import DataDetection from "@/components/DataDetection";
import TransformView from "@/components/TransformView";
import AnalyticsPanel from "@/components/AnalyticsPanel";
import ExportPanel from "@/components/ExportPanel";
import Stepper from "@/components/Stepper";
import {
  ArrowRight,
  ArrowLeft,
  Zap,
} from "lucide-react";

export default function AppPage() {
  const [step, setStep] = useState<Step>("upload");
  const [completedSteps, setCompletedSteps] = useState<Step[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [dataset, setDataset] = useState<DatasetInfo | null>(null);
  const [transformations, setTransformations] = useState<NormalizedData[]>([]);
  const [normalizedData, setNormalizedData] = useState<
    Record<string, string | number | null>[]
  >([]);
  const [fileName, setFileName] = useState("");
  const [analysisResults, setAnalysisResults] = useState<AnalysisResult[]>([]);
  const [crossResults, setCrossResults] = useState<CrossAnalysisResult[]>([]);

  const completeStep = (s: Step) => {
    setCompletedSteps((prev) => (prev.includes(s) ? prev : [...prev, s]));
  };

  const handleFileLoaded = useCallback(async (file: File) => {
    setIsLoading(true);
    setFileName(file.name);
    try {
      const rawData = await parseFile(file);
      const info = analyzeDataset(rawData, file.name);

      // Convert inconsistent 0/1 columns to Oui/Non
      const { convertedData, convertedColumns } = convertBinaryToOuiNon(info);
      if (convertedColumns.length > 0) {
        info.rawData = convertedData;
      }
      setDataset(info);

      // Auto-normalize multi-choice columns
      const { normalizedData: normData, transformations: transforms } =
        normalizeMultiChoice(info);
      setNormalizedData(normData);
      setTransformations(transforms);

      completeStep("upload");
      setStep("detect");
    } catch (err) {
      console.error("Failed to parse file:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleNext = () => {
    const stepOrder: Step[] = ["upload", "detect", "transform", "analyze", "export"];
    const currentIdx = stepOrder.indexOf(step);
    if (currentIdx < stepOrder.length - 1) {
      completeStep(step);
      setStep(stepOrder[currentIdx + 1]);
    }
  };

  const handlePrev = () => {
    const stepOrder: Step[] = ["upload", "detect", "transform", "analyze", "export"];
    const currentIdx = stepOrder.indexOf(step);
    if (currentIdx > 0) {
      setStep(stepOrder[currentIdx - 1]);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-gray-200 bg-white/80 backdrop-blur-lg">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600">
              <Zap className="h-4 w-4 text-white" />
            </div>
            <span className="text-lg font-bold text-gray-900">InsightFlow</span>
          </div>
          {dataset && (
            <Stepper
              currentStep={step}
              completedSteps={completedSteps}
              onStepClick={setStep}
            />
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-4 py-8">
        {/* Upload Step */}
        {step === "upload" && (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="mb-8 text-center">
              <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">
                Transformez vos données en quelques secondes
              </h1>
              <p className="mt-3 text-lg text-gray-500 max-w-xl mx-auto">
                Chargez votre fichier CSV ou Excel et laissez InsightFlow nettoyer,
                normaliser et analyser vos données automatiquement — sans formules.
              </p>
            </div>
            <FileUpload onFileLoaded={handleFileLoaded} isLoading={isLoading} />

            {/* Feature highlights */}
            <div className="mt-16 grid grid-cols-1 gap-6 sm:grid-cols-3 max-w-3xl">
              {[
                {
                  title: "Auto-détection",
                  desc: "Identifie automatiquement les colonnes à choix multiples, démographiques et numériques.",
                },
                {
                  title: "Normalisation intelligente",
                  desc: "Sépare les valeurs séparées par des virgules en colonnes binaires.",
                },
                {
                  title: "Analytique instantanée",
                  desc: "NB.SI, pourcentages, moyennes et analyses croisées en un clic.",
                },
              ].map((f) => (
                <div key={f.title} className="rounded-xl border border-gray-200 bg-white p-5">
                  <h3 className="text-sm font-semibold text-gray-800">{f.title}</h3>
                  <p className="mt-1 text-xs text-gray-500">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Detect Step */}
        {step === "detect" && dataset && (
          <div>
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-900">Détection des données</h2>
              <p className="text-sm text-gray-500 mt-1">
                InsightFlow a analysé la structure de votre jeu de données. Vérifiez les types de colonnes détectés ci-dessous.
              </p>
            </div>
            <DataDetection dataset={dataset} />
          </div>
        )}

        {/* Transform Step */}
        {step === "transform" && dataset && (
          <div>
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-900">Transformation des données</h2>
              <p className="text-sm text-gray-500 mt-1">
                Les colonnes à choix multiples ont été normalisées en colonnes d&apos;indicateurs binaires.
              </p>
            </div>
            <TransformView
              transformations={transformations}
              normalizedData={normalizedData}
            />
          </div>
        )}

        {/* Analyze Step */}
        {step === "analyze" && dataset && (
          <div>
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-900">Analytique</h2>
              <p className="text-sm text-gray-500 mt-1">
                Lancez des NB.SI, pourcentages, moyennes et analyses croisées sur vos données transformées.
              </p>
            </div>
            <AnalyticsPanel
              data={normalizedData}
              dataset={dataset}
              onAnalysisResults={(results) => setAnalysisResults(results)}
              onCrossResults={(result) => setCrossResults(result ? [result] : [])}
            />
          </div>
        )}

        {/* Export Step */}
        {step === "export" && (
          <div>
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-900">Exporter</h2>
              <p className="text-sm text-gray-500 mt-1">
                Téléchargez votre jeu de données nettoyé et prêt à l&apos;analyse.
              </p>
            </div>
            <ExportPanel
              data={normalizedData}
              fileName={fileName}
              analysisResults={analysisResults}
              crossResults={crossResults}
            />
          </div>
        )}

        {/* Navigation */}
        {step !== "upload" && (
          <div className="mt-8 flex items-center justify-between">
            <button
              onClick={handlePrev}
              className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Retour
            </button>
            {step !== "export" && (
              <button
                onClick={handleNext}
                className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
              >
                Suivant
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
