import React from 'react';
import { Sparkles, ShieldAlert, Github } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-white border-t border-slate-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
                <Sparkles className="w-4 h-4" />
              </div>
              <span className="font-bold text-slate-900 tracking-tight">
                SkillMatch <span className="text-indigo-600">AI</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Intelligent Resume Analysis & Job Matching Platform. Built with supervised machine learning,
              sentence transformers, and semantic information retrieval.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wider mb-3">
              Decision Support Notice
            </h4>
            <div className="flex items-start gap-2 p-3 bg-amber-50/70 rounded-lg border border-amber-200/60">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-[11px] text-amber-800 leading-relaxed">
                SkillMatch AI produces algorithmic similarity scores and keyword heuristics. These scores
                represent decision support metrics and <strong>never indicate a probability of getting hired</strong>.
              </p>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wider mb-3">
              Architecture & Stack
            </h4>
            <ul className="text-xs text-slate-500 space-y-1.5">
              <li>• FastAPI (Python 3.14) + scikit-learn + SentenceTransformers</li>
              <li>• Node.js Express + TypeScript + MongoDB</li>
              <li>• React 18 + Vite + Tailwind CSS + Recharts</li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <p>© {new Date().getFullYear()} SkillMatch AI. Portfolio & Machine Learning Demonstration Project.</p>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800">
              <Github className="w-3.5 h-3.5" /> Open Source Portfolio
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
