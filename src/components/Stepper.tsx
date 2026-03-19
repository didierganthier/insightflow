"use client";

import { Step } from "@/lib/types";
import { Upload, Search, Repeat, BarChart3, Download, Check } from "lucide-react";

const steps: { key: Step; label: string; icon: React.ReactNode }[] = [
  { key: "upload", label: "Charger", icon: <Upload className="h-4 w-4" /> },
  { key: "detect", label: "Détecter", icon: <Search className="h-4 w-4" /> },
  { key: "transform", label: "Transformer", icon: <Repeat className="h-4 w-4" /> },
  { key: "analyze", label: "Analyser", icon: <BarChart3 className="h-4 w-4" /> },
  { key: "export", label: "Exporter", icon: <Download className="h-4 w-4" /> },
];

interface StepperProps {
  currentStep: Step;
  completedSteps: Step[];
  onStepClick: (step: Step) => void;
}

export default function Stepper({ currentStep, completedSteps, onStepClick }: StepperProps) {
  const currentIndex = steps.findIndex((s) => s.key === currentStep);

  return (
    <nav className="flex items-center justify-center gap-1 sm:gap-2">
      {steps.map((step, i) => {
        const isCompleted = completedSteps.includes(step.key);
        const isCurrent = step.key === currentStep;
        const isClickable = isCompleted || i <= currentIndex;

        return (
          <div key={step.key} className="flex items-center">
            <button
              onClick={() => isClickable && onStepClick(step.key)}
              disabled={!isClickable}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all sm:px-4 sm:py-2 sm:text-sm ${
                isCurrent
                  ? "bg-blue-600 text-white shadow-md"
                  : isCompleted
                  ? "bg-green-100 text-green-700 hover:bg-green-200"
                  : "bg-gray-100 text-gray-400 cursor-not-allowed"
              }`}
            >
              {isCompleted && !isCurrent ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                step.icon
              )}
              <span className="hidden sm:inline">{step.label}</span>
            </button>
            {i < steps.length - 1 && (
              <div
                className={`mx-1 h-px w-4 sm:w-8 ${
                  i < currentIndex ? "bg-green-400" : "bg-gray-200"
                }`}
              />
            )}
          </div>
        );
      })}
    </nav>
  );
}
