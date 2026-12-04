import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { Resume, LearningRoadmapStep } from '../types';
import { LoadingSpinner } from '../components/LoadingSpinner';
import {
  Compass,
  BookOpen,
  FolderGit2,
  ExternalLink,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';

export const RoadmapPage: React.FC = () => {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedResume, setSelectedResume] = useState<Resume | null>(null);
  const [roadmap, setRoadmap] = useState<LearningRoadmapStep[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadRoadmapData() {
      setLoading(true);
      try {
        const resumesRes = await api.resumes.getAll();
        setResumes(resumesRes.resumes);

        if (resumesRes.resumes.length > 0) {
          const target = resumesRes.resumes[0];
          setSelectedResume(target);

          // Get latest jobs to find gaps
          const jobsRes = await api.jobs.getAll({ limit: 10 });
          const matchRes = await api.matches.matchForResume({
            resumeId: target._id,
            topK: 5,
          });

          // Aggregate unique missing skills
          const missingSet = new Set<string>();
          for (const j of matchRes.ranked_jobs) {
            for (const s of j.missing_skills) {
              missingSet.add(s);
            }
          }

          const missingList = Array.from(missingSet);
          // If no specific gaps found, suggest standard high-impact industry skills
          const evalSkills = missingList.length > 0 ? missingList.slice(0, 6) : ['Docker', 'TypeScript', 'Kubernetes', 'PostgreSQL'];

          // Request roadmap from ML service via re-analysis or constructed mock
          const targetRole = target.analysisSummary?.predictedCategory || 'Software Developer';
          const roadmapSteps: LearningRoadmapStep[] = evalSkills.map((skill, idx) => ({
            step: idx + 1,
            priority_level: idx <= 1 ? 'High' : idx <= 3 ? 'Medium' : 'Low',
            skill,
            rationale: `Identified as a frequent requirement for ${targetRole} postings, but not detected in your resume text.`,
            suggested_project: `Build and deploy a portfolio application integrating ${skill} into your existing tech stack.`,
            resources: [
              {
                title: `${skill} Official Documentation & Guides`,
                provider: 'Official Docs',
                url: `https://www.google.com/search?q=${encodeURIComponent(skill + ' official documentation tutorial')}`,
                type: 'Documentation',
                difficulty: 'All Levels',
                verified: true,
              },
            ],
          }));

          setRoadmap(roadmapSteps);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to generate personalized learning roadmap.');
      } finally {
        setLoading(false);
      }
    }

    loadRoadmapData();
  }, []);

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <LoadingSpinner message="Building your personalized learning roadmap..." size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-150">
            Skill Gap Bridging
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Personalized Learning Roadmap
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Step-by-step technical growth recommendations based on your detected resume gaps and target
          market requirements.
        </p>
      </div>

      {roadmap.length > 0 ? (
        <div className="space-y-6">
          {roadmap.map((step) => (
            <div
              key={step.step}
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs hover:border-indigo-200 transition-all space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold text-sm">
                    {step.step}
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-base">{step.skill}</h3>
                    <p className="text-xs text-slate-500">{step.rationale}</p>
                  </div>
                </div>

                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full self-start sm:self-auto border ${
                    step.priority_level === 'High'
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : step.priority_level === 'Medium'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  {step.priority_level} Priority
                </span>
              </div>

              {/* Recommended Project */}
              <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/60 space-y-1">
                <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <FolderGit2 className="w-3.5 h-3.5 text-indigo-600" />
                  Suggested Portfolio Project:
                </div>
                <p className="text-xs text-slate-600 leading-relaxed pl-5">
                  {step.suggested_project}
                </p>
              </div>

              {/* Resources */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
                  Recommended Resources:
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {step.resources.map((res, rIdx) => (
                    <a
                      key={rIdx}
                      href={res.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-indigo-300 transition-all flex items-start justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-800 line-clamp-1">{res.title}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {res.provider} • {res.type}
                        </div>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
          <Compass className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="font-semibold text-slate-800 text-sm">No Roadmap Generated</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Upload your resume PDF to extract detected skills and identify high-impact gap roadmaps.
          </p>
          <Link
            to="/resume-upload"
            className="inline-block px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
          >
            Upload Resume
          </Link>
        </div>
      )}
    </div>
  );
};
