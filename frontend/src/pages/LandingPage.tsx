import React from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Search,
  Sparkles,
  Compass,
  CheckCircle2,
  BarChart3,
  ShieldAlert,
  ArrowRight,
  Cpu,
  Layers,
  Database,
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  return (
    <div className="space-y-16 py-4">
      {/* Hero Section */}
      <section className="text-center max-w-4xl mx-auto space-y-6 pt-6 sm:pt-12">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-200/80 text-xs font-semibold text-indigo-700 mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Supervised ML & Sentence-Transformers Integration</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.15]">
          Intelligent Resume Analysis &{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-indigo-500">
            Semantic Job Matching
          </span>
        </h1>

        <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
          SkillMatch AI bridges the gap between job candidates and opportunities. We extract skills
          with contextual evidence, predict job categories using supervised machine learning, and
          rank roles through explainable hybrid scoring.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
          <Link
            to="/register"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm shadow-indigo-200 transition-all hover:shadow-md"
          >
            Start Candidate Analysis <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/jobs"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm border border-slate-200 shadow-xs transition-colors"
          >
            Explore Demo Jobs
          </Link>
        </div>

        {/* Ethical Decision-Support Notice */}
        <div className="mt-6 p-4 rounded-xl bg-amber-50/80 border border-amber-200 max-w-xl mx-auto text-left flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-xs font-bold text-amber-900">Decision-Support Platform Notice</h4>
            <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">
              SkillMatch AI calculates text similarity and skill overlap heuristics. Component scores
              reflect semantic closeness and taxonomy matches—<strong>never hiring probabilities</strong>.
            </p>
          </div>
        </div>
      </section>

      {/* Core Workflow Steps */}
      <section className="max-w-5xl mx-auto">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-bold text-slate-900">How SkillMatch AI Works</h2>
          <p className="text-sm text-slate-500 mt-1">Four transparent, mathematically grounded stages</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs hover:border-indigo-200 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-base mb-4">
              1
            </div>
            <h3 className="font-semibold text-slate-900 text-base mb-1.5">PDF Extraction</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              PyMuPDF parses resume structure into clean text, filtering scanned documents with graceful
              degradation.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs hover:border-indigo-200 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-base mb-4">
              2
            </div>
            <h3 className="font-semibold text-slate-900 text-base mb-1.5">Evidence Extraction</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Boundary-aware taxonomy identifies 50+ technical skills with exact resume evidence snippets.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs hover:border-indigo-200 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-base mb-4">
              3
            </div>
            <h3 className="font-semibold text-slate-900 text-base mb-1.5">ML Classification</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Supervised TF-IDF + Logistic Regression predicts primary job categories with calibrated confidence.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs hover:border-indigo-200 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-base mb-4">
              4
            </div>
            <h3 className="font-semibold text-slate-900 text-base mb-1.5">Hybrid Matching</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Dense MiniLM embeddings (60%) combined with Jaccard-style skill overlap (40%) rank suitable roles.
            </p>
          </div>
        </div>
      </section>

      {/* Feature Highlight Cards */}
      <section className="max-w-5xl mx-auto bg-gradient-to-b from-white to-slate-50/50 p-8 sm:p-10 rounded-3xl border border-slate-200">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-slate-900 text-base">Explainable Match Breakdown</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Inspect exactly why a job was ranked high: view matched skills, potential skill gaps, and
              underlying semantic similarity scores.
            </p>
          </div>

          <div className="space-y-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Compass className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-slate-900 text-base">Actionable Skill Roadmap</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Receive prioritized learning resources and concrete portfolio project suggestions for missing
              skills to accelerate interview readiness.
            </p>
          </div>

          <div className="space-y-3">
            <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <BarChart3 className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-slate-900 text-base">Application Tracker & Admin</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Track candidate status across Applied, Interviewing, and Offer stages. Admins manage jobs and
              view aggregate hiring metrics safely.
            </p>
          </div>
        </div>
      </section>

      {/* Tech Stack Matrix */}
      <section className="max-w-4xl mx-auto text-center space-y-6">
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">
          Engineered With Modern Enterprise Technologies
        </h3>
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6 text-xs font-semibold text-slate-600">
          <span className="px-3 py-1.5 bg-white rounded-lg border border-slate-200 shadow-xs">FastAPI</span>
          <span className="px-3 py-1.5 bg-white rounded-lg border border-slate-200 shadow-xs">scikit-learn</span>
          <span className="px-3 py-1.5 bg-white rounded-lg border border-slate-200 shadow-xs">Sentence-Transformers</span>
          <span className="px-3 py-1.5 bg-white rounded-lg border border-slate-200 shadow-xs">PyMuPDF</span>
          <span className="px-3 py-1.5 bg-white rounded-lg border border-slate-200 shadow-xs">Node.js Express</span>
          <span className="px-3 py-1.5 bg-white rounded-lg border border-slate-200 shadow-xs">TypeScript</span>
          <span className="px-3 py-1.5 bg-white rounded-lg border border-slate-200 shadow-xs">MongoDB</span>
          <span className="px-3 py-1.5 bg-white rounded-lg border border-slate-200 shadow-xs">React 18</span>
          <span className="px-3 py-1.5 bg-white rounded-lg border border-slate-200 shadow-xs">Tailwind CSS</span>
        </div>
      </section>
    </div>
  );
};
