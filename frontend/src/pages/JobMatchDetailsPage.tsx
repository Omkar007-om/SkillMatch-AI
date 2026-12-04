import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { Job, JobMatch, Resume } from '../types';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ScoreGauge } from '../components/ScoreGauge';
import { SkillBadge } from '../components/SkillBadge';
import {
  Briefcase,
  MapPin,
  Bookmark,
  CheckSquare,
  Sparkles,
  ArrowLeft,
  ExternalLink,
  ShieldAlert,
  Compass,
  AlertCircle,
  BookOpen,
} from 'lucide-react';

export const JobMatchDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [job, setJob] = useState<Job | null>(null);
  const [match, setMatch] = useState<JobMatch | null>(null);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<string>(
    searchParams.get('resumeId') || ''
  );
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const [jobRes, resumesRes, savedRes] = await Promise.all([
          api.jobs.getById(id),
          api.resumes.getAll(),
          api.savedJobs.getAll(),
        ]);

        setJob(jobRes.job);
        setResumes(resumesRes.resumes);
        setIsSaved(savedRes.savedJobs.some((s) => s.jobId._id === id || (s.jobId as any) === id));

        const targetResumeId = selectedResumeId || (resumesRes.resumes[0]?._id ?? '');
        if (targetResumeId) {
          setSelectedResumeId(targetResumeId);
          // Run matching
          const matchRes = await api.matches.matchForResume({
            resumeId: targetResumeId,
            topK: 10,
          });
          const currentMatch = matchRes.ranked_jobs.find((m) => m.job_id === id);
          if (currentMatch) {
            setMatch(currentMatch);
          }
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load job match details.');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id, selectedResumeId]);

  const handleToggleSave = async () => {
    if (!id) return;
    try {
      if (isSaved) {
        await api.savedJobs.unsave(id);
        setIsSaved(false);
      } else {
        await api.savedJobs.save(id);
        setIsSaved(true);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleApply = async () => {
    if (!id) return;
    try {
      await api.applications.create({ jobId: id, status: 'Applied' });
      alert('Application tracked successfully!');
    } catch (err: any) {
      alert(err.message || 'Application already recorded.');
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <LoadingSpinner message="Calculating semantic match breakdown..." size="lg" />
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="p-6 bg-rose-50 border border-rose-200 rounded-xl text-rose-700">
        <p className="text-sm">{error || 'Job not found.'}</p>
        <Link to="/jobs" className="text-xs font-semibold underline mt-2 inline-block">
          Return to Jobs List
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Back button */}
      <Link
        to="/jobs"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Jobs Discovery
      </Link>

      {/* Job Header Card */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-150">
                {job.category}
              </span>
              <span className="text-xs font-medium text-slate-400">
                • {job.experienceLevel} Level
              </span>
              <span className="text-xs font-medium text-slate-400">• {job.employmentType}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {job.title}
            </h1>
            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500 mt-2">
              <span className="font-semibold text-slate-800">{job.company}</span>
              <span className="flex items-center gap-1">
                <MapPin className="w-4 h-4" />
                {job.location} {job.isRemote && '(Remote)'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleToggleSave}
              className={`p-2.5 rounded-xl border transition-colors ${
                isSaved
                  ? 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
              title={isSaved ? 'Unsave Job' : 'Save Job'}
            >
              <Bookmark className={`w-5 h-5 ${isSaved ? 'fill-sky-700' : ''}`} />
            </button>
            <button
              onClick={handleApply}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-xs transition-colors"
            >
              Track Application
            </button>
          </div>
        </div>

        {/* Explainable Match Scoring Breakdown */}
        {match && (
          <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-50 to-indigo-50/40 border border-indigo-100 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <h3 className="font-bold text-slate-900 text-sm">
                  Explainable Hybrid Match Calculation
                </h3>
              </div>
              <span className="text-[11px] font-semibold text-indigo-700 bg-white px-2.5 py-1 rounded-md border border-indigo-150">
                Algorithm: {match.model_used}
              </span>
            </div>

            <ScoreGauge
              score={match.final_score}
              componentScores={match.component_scores}
              size="lg"
              showBreakdown={true}
            />

            <div className="p-3 bg-white/80 rounded-xl border border-indigo-100 text-[11px] text-slate-600 space-y-1">
              <div className="font-semibold text-slate-800">Scoring Formula:</div>
              <code>
                Final Score = ({match.component_scores.weights.semantic} × Semantic Similarity) + (
                {match.component_scores.weights.skill} × Skill Overlap Ratio)
              </code>
            </div>
          </div>
        )}

        {/* Ethical Disclaimer */}
        <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-900 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Decision Support Notice:</strong> The final ranking score is an algorithmic match
            heuristic based on semantic text similarity and skill taxonomy overlap. It does <strong>not</strong>{' '}
            represent hiring probability or candidate qualification.
          </p>
        </div>

        {/* Job Description */}
        <div className="space-y-2 pt-4 border-t border-slate-100">
          <h3 className="font-bold text-slate-900 text-sm">Role Description</h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
            {job.description}
          </p>
        </div>

        {/* Skills Evaluation Comparison */}
        <div className="space-y-4 pt-4 border-t border-slate-100">
          <h3 className="font-bold text-slate-900 text-sm">Skills Analysis</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Matched Skills */}
            <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200/60 space-y-2">
              <span className="font-bold text-xs text-emerald-800 flex items-center gap-1.5">
                Matched Skills ({match?.matched_skills?.length || 0})
              </span>
              <div className="flex flex-wrap gap-1.5">
                {match?.matched_skills && match.matched_skills.length > 0 ? (
                  match.matched_skills.map((s, idx) => (
                    <SkillBadge key={idx} name={s} type="matched" />
                  ))
                ) : (
                  <span className="text-xs text-slate-400">No overlapping skills detected.</span>
                )}
              </div>
            </div>

            {/* Missing Skills */}
            <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-200/60 space-y-2">
              <span className="font-bold text-xs text-amber-800 flex items-center gap-1.5">
                Potential Skill Gaps ({match?.missing_skills?.length || 0})
              </span>
              <div className="flex flex-wrap gap-1.5">
                {match?.missing_skills && match.missing_skills.length > 0 ? (
                  match.missing_skills.map((s, idx) => (
                    <SkillBadge key={idx} name={s} type="missing" />
                  ))
                ) : (
                  <span className="text-xs text-emerald-700 font-semibold">
                    All required skills found in resume!
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Roadmap Action shortcut */}
        {match?.missing_skills && match.missing_skills.length > 0 && (
          <div className="p-5 rounded-2xl bg-indigo-50/60 border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h4 className="font-bold text-indigo-950 text-sm flex items-center gap-2">
                <Compass className="w-4 h-4 text-indigo-600" />
                Want to bridge these skill gaps?
              </h4>
              <p className="text-xs text-indigo-700 mt-0.5">
                View verified documentation tutorials and recommended portfolio projects in your Roadmap.
              </p>
            </div>
            <Link
              to="/roadmap"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs shrink-0"
            >
              Open Learning Roadmap →
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};
