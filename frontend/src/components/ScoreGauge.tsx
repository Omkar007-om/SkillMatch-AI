import React from 'react';
import { ComponentScores } from '../types';

interface ScoreGaugeProps {
  score: number;
  componentScores?: ComponentScores;
  size?: 'sm' | 'md' | 'lg';
  showBreakdown?: boolean;
}

export const ScoreGauge: React.FC<ScoreGaugeProps> = ({
  score,
  componentScores,
  size = 'md',
  showBreakdown = false,
}) => {
  // Color scale
  const getColor = (s: number) => {
    if (s >= 75) return 'text-emerald-700 bg-emerald-50 border-emerald-200';
    if (s >= 50) return 'text-indigo-700 bg-indigo-50 border-indigo-200';
    if (s >= 30) return 'text-amber-700 bg-amber-50 border-amber-200';
    return 'text-slate-600 bg-slate-50 border-slate-200';
  };

  const getProgressColor = (s: number) => {
    if (s >= 75) return 'bg-emerald-500';
    if (s >= 50) return 'bg-indigo-500';
    if (s >= 30) return 'bg-amber-500';
    return 'bg-slate-400';
  };

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-sm px-2.5 py-1',
    lg: 'text-lg px-3.5 py-1.5 font-bold',
  };

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-2">
        <span
          className={`inline-flex items-center font-bold rounded-md border ${getColor(
            score
          )} ${sizeClasses[size]}`}
        >
          {score.toFixed(1)}% Match
        </span>
      </div>

      {showBreakdown && componentScores && (
        <div className="mt-3 space-y-2 text-xs">
          <div>
            <div className="flex justify-between text-slate-500 mb-1">
              <span>Semantic Similarity (w={componentScores.weights.semantic})</span>
              <span className="font-semibold text-slate-700">
                {componentScores.semantic_similarity_percentage.toFixed(1)}%
              </span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div
                className={`h-full ${getProgressColor(
                  componentScores.semantic_similarity_percentage
                )}`}
                style={{ width: `${Math.min(100, componentScores.semantic_similarity_percentage)}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-slate-500 mb-1">
              <span>Skill Overlap (w={componentScores.weights.skill})</span>
              <span className="font-semibold text-slate-700">
                {componentScores.skills_overlap_percentage.toFixed(1)}%
              </span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div
                className={`h-full ${getProgressColor(
                  componentScores.skills_overlap_percentage
                )}`}
                style={{ width: `${Math.min(100, componentScores.skills_overlap_percentage)}%` }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
