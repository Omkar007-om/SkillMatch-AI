import React, { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { Job, JobMatch, Resume } from '../types';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ScoreGauge } from '../components/ScoreGauge';
import { SkillBadge } from '../components/SkillBadge';
import {
  Search,
  Filter,
  Bookmark,
  CheckSquare,
  Sparkles,
  MapPin,
  Briefcase,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Info,
  CheckCircle,
} from 'lucide-react';

export const JobDiscoveryPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [matchesMap, setMatchesMap] = useState<Record<string, JobMatch>>({});
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<string>(
    searchParams.get('resumeId') || ''
  );
  const [savedJobIds, setSavedJobIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [matchingLoading, setMatchingLoading] = useState(false);
  const [totalJobs, setTotalJobs] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);

  // Filters state
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [categoryFilter, setCategoryFilter] = useState(searchParams.get('category') || '');
  const [expFilter, setExpFilter] = useState(searchParams.get('exp') || '');
  const [remoteOnly, setRemoteOnly] = useState(searchParams.get('remote') === 'true');

  // Load candidate resumes and saved jobs
  useEffect(() => {
    async function loadUserData() {
      try {
        const [resumesRes, savedRes] = await Promise.all([
          api.resumes.getAll(),
          api.savedJobs.getAll(),
        ]);
        setResumes(resumesRes.resumes);
        setSavedJobIds(new Set(savedRes.savedJobs.map((s) => s.jobId._id || (s.jobId as any))));

        if (!selectedResumeId && resumesRes.resumes.length > 0) {
          setSelectedResumeId(resumesRes.resumes[0]._id);
        }
      } catch (err) {
        console.warn('Could not load user data:', err);
      }
    }
    loadUserData();
  }, []);

  // Fetch jobs
  const fetchJobs = async () => {
    setLoading(true);
    try {
      const data = await api.jobs.getAll({
        page,
        limit: 10,
        search: searchTerm || undefined,
        category: categoryFilter || undefined,
        experienceLevel: expFilter || undefined,
        isRemote: remoteOnly ? true : undefined,
      });
      setJobs(data.jobs);
      setTotalJobs(data.pagination.total);
      setTotalPages(data.pagination.totalPages);

      // Trigger hybrid matching if a resume is selected
      if (selectedResumeId && data.jobs.length > 0) {
        runMatchingForJobs(selectedResumeId, data.jobs);
      }
    } catch (err) {
      console.error('Failed to fetch jobs:', err);
    } finally {
      setLoading(false);
    }
  };

  const runMatchingForJobs = async (resumeId: string, currentJobs: Job[]) => {
    setMatchingLoading(true);
    try {
      const matchRes = await api.matches.matchForResume({
        resumeId,
        topK: 50,
      });
      const map: Record<string, JobMatch> = {};
      for (const m of matchRes.ranked_jobs) {
        map[m.job_id] = m;
      }
      setMatchesMap(map);
    } catch (err) {
      console.warn('Matching call failed:', err);
    } finally {
      setMatchingLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, [page, categoryFilter, expFilter, remoteOnly]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchJobs();
  };

  const handleToggleSaveJob = async (jobId: string) => {
    const isSaved = savedJobIds.has(jobId);
    try {
      if (isSaved) {
        await api.savedJobs.unsave(jobId);
        const next = new Set(savedJobIds);
        next.delete(jobId);
        setSavedJobIds(next);
      } else {
        await api.savedJobs.save(jobId);
        const next = new Set(savedJobIds);
        next.add(jobId);
        setSavedJobIds(next);
      }
    } catch (err) {
      console.error('Failed to toggle save job:', err);
    }
  };

  const handleApply = async (jobId: string) => {
    try {
      await api.applications.create({ jobId, status: 'Applied' });
      alert('Application recorded in tracker successfully!');
    } catch (err: any) {
      alert(err.message || 'Application already recorded.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Discover Opportunities
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Browse active jobs with AI semantic similarity and skill overlap analysis.
          </p>
        </div>

        {/* Resume Match Selector */}
        {resumes.length > 0 && (
          <div className="flex items-center gap-2 bg-white px-3.5 py-2 rounded-xl border border-slate-200 shadow-xs">
            <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
            <span className="text-xs font-semibold text-slate-700 whitespace-nowrap">Match Against:</span>
            <select
              value={selectedResumeId}
              onChange={(e) => {
                setSelectedResumeId(e.target.value);
                if (jobs.length > 0) runMatchingForJobs(e.target.value, jobs);
              }}
              className="text-xs font-medium text-slate-800 bg-transparent focus:outline-none cursor-pointer"
            >
              {resumes.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.originalFileName} ({r.analysisSummary?.predictedCategory || 'Resume'})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by job title, company name, or technology..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-xs transition-colors shrink-0"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-1.5 text-slate-500 font-medium">
            <Filter className="w-3.5 h-3.5" />
            <span>Filters:</span>
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none"
          >
            <option value="">All Categories</option>
            <option value="Software Developer">Software Developer</option>
            <option value="Data Science">Data Science</option>
            <option value="DevOps Engineer">DevOps Engineer</option>
            <option value="Machine Learning">Machine Learning</option>
            <option value="Database Administrator">Database Administrator</option>
            <option value="Web Developer">Web Developer</option>
          </select>

          <select
            value={expFilter}
            onChange={(e) => {
              setExpFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none"
          >
            <option value="">All Experience Levels</option>
            <option value="Entry">Entry Level</option>
            <option value="Mid">Mid Level</option>
            <option value="Senior">Senior Level</option>
            <option value="Lead">Lead Level</option>
          </select>

          <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700 select-none">
            <input
              type="checkbox"
              checked={remoteOnly}
              onChange={(e) => {
                setRemoteOnly(e.target.checked);
                setPage(1);
              }}
              className="rounded text-indigo-600 focus:ring-indigo-500 h-3.5 w-3.5"
            />
            Remote Positions Only
          </label>
        </div>
      </div>

      {/* Jobs Listing */}
      {loading ? (
        <div className="py-20 flex justify-center">
          <LoadingSpinner message="Searching opportunities..." size="lg" />
        </div>
      ) : jobs.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
          <Briefcase className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="font-semibold text-slate-800 text-sm">No Jobs Found</h3>
          <p className="text-xs text-slate-500">
            Try adjusting your search query, clearing filters, or seeding demo jobs.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {jobs.map((job) => {
            const matchInfo = matchesMap[job._id];
            const isSaved = savedJobIds.has(job._id);

            return (
              <div
                key={job._id}
                className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs hover:border-indigo-200 transition-all space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        {job.category}
                      </span>
                      <span className="text-[10px] font-medium text-slate-400">
                        • {job.experienceLevel} Level
                      </span>
                      <span className="text-[10px] font-medium text-slate-400">
                        • {job.employmentType}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-slate-900 mt-1">{job.title}</h2>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                      <span className="font-semibold text-slate-700">{job.company}</span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {job.location} {job.isRemote && '(Remote)'}
                      </span>
                    </div>
                  </div>

                  {/* Match Gauge if available */}
                  {matchInfo && (
                    <div className="sm:text-right shrink-0">
                      <ScoreGauge
                        score={matchInfo.final_score}
                        componentScores={matchInfo.component_scores}
                        size="md"
                      />
                    </div>
                  )}
                </div>

                <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                  {job.description}
                </p>

                {/* Skills tags */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-slate-400 mr-1">Required:</span>
                    {job.requiredSkills.map((s, idx) => {
                      const isMatched = matchInfo?.matched_skills?.includes(s);
                      const isMissing = matchInfo?.missing_skills?.includes(s);
                      return (
                        <SkillBadge
                          key={idx}
                          name={s}
                          type={isMatched ? 'matched' : isMissing ? 'missing' : 'neutral'}
                        />
                      );
                    })}
                  </div>

                  {matchInfo?.missing_skills && matchInfo.missing_skills.length > 0 && (
                    <div className="text-[11px] text-amber-700 font-medium">
                      Skill Gaps Detected: {matchInfo.missing_skills.join(', ')}
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggleSaveJob(job._id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                        isSaved
                          ? 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-sky-700' : ''}`} />
                      {isSaved ? 'Saved' : 'Save Job'}
                    </button>

                    <button
                      onClick={() => handleApply(job._id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 transition-colors"
                    >
                      <CheckSquare className="w-3.5 h-3.5 text-indigo-600" />
                      Track Application
                    </button>
                  </div>

                  <Link
                    to={`/jobs/${job._id}${selectedResumeId ? `?resumeId=${selectedResumeId}` : ''}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    View Match Details & Roadmaps →
                  </Link>
                </div>
              </div>
            );
          })}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-6 border-t border-slate-200">
              <span className="text-xs text-slate-500">
                Showing page {page} of {totalPages} ({totalJobs} total jobs)
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                  className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-40 hover:bg-slate-50"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages}
                  className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-40 hover:bg-slate-50"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
