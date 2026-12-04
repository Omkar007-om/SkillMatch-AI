import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { DashboardSummary } from '../types';
import { LoadingSpinner } from '../components/LoadingSpinner';
import {
  FileText,
  Bookmark,
  CheckSquare,
  Briefcase,
  ArrowRight,
  TrendingUp,
  AlertCircle,
  Sparkles,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

export const DashboardPage: React.FC = () => {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const summary = await api.dashboard.getSummary();
      setData(summary);
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <LoadingSpinner message="Loading candidate analytics..." size="lg" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p className="text-sm">{error || 'Could not load dashboard data.'}</p>
        </div>
        <button
          onClick={fetchDashboard}
          className="px-3 py-1.5 bg-rose-600 text-white rounded-lg text-xs font-semibold hover:bg-rose-700"
        >
          Retry
        </button>
      </div>
    );
  }

  // Prepare chart data from application status counts
  const chartData = Object.entries(data.metrics.applicationStatuses).map(([status, count]) => ({
    status,
    count,
  }));

  const STATUS_COLORS: Record<string, string> = {
    Applied: '#6366f1',
    Interviewing: '#0ea5e9',
    Offer: '#10b981',
    Rejected: '#f43f5e',
    Withdrawn: '#94a3b8',
  };

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Welcome, {data.user.name.split(' ')[0]}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Track your resume ML analysis, application pipelines, and skill recommendations.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/resume-upload"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs shadow-xs transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            Upload New Resume
          </Link>
          <Link
            to="/jobs"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-medium text-xs border border-slate-200 shadow-xs transition-colors"
          >
            <Briefcase className="w-3.5 h-3.5" />
            Find Jobs
          </Link>
        </div>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Resumes
            </div>
            <div className="text-2xl font-extrabold text-slate-900 mt-0.5">
              {data.metrics.totalResumes}
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
            <Bookmark className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Saved Jobs
            </div>
            <div className="text-2xl font-extrabold text-slate-900 mt-0.5">
              {data.metrics.savedJobsCount}
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckSquare className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Applications
            </div>
            <div className="text-2xl font-extrabold text-slate-900 mt-0.5">
              {data.metrics.totalApplications}
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Briefcase className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Active Listings
            </div>
            <div className="text-2xl font-extrabold text-slate-900 mt-0.5">
              {data.metrics.activeJobsInPlatform}
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Latest Resume ML Analysis & Application Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Latest Resume Status Widget */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs lg:col-span-1 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                Latest ML Analysis
              </h3>
              <span className="text-[10px] font-semibold uppercase px-2 py-0.5 bg-slate-100 text-slate-600 rounded">
                Supervised Model
              </span>
            </div>

            {data.latestResume ? (
              <div className="mt-5 space-y-4">
                <div>
                  <div className="text-xs text-slate-400 font-medium">Uploaded Document</div>
                  <div className="text-sm font-semibold text-slate-800 truncate mt-0.5">
                    {data.latestResume.fileName}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-150">
                  <div className="text-[11px] font-semibold text-indigo-800 uppercase tracking-wider">
                    Predicted Role Category
                  </div>
                  <div className="text-base font-bold text-indigo-950 mt-0.5">
                    {data.latestResume.predictedCategory || 'Unclassified'}
                  </div>
                  {data.latestResume.modelConfidence !== undefined && (
                    <div className="text-xs text-indigo-600 font-medium mt-1">
                      Model Confidence: {(data.latestResume.modelConfidence * 100).toFixed(1)}%
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs text-slate-600 px-1">
                  <span>Skills Identified in Text</span>
                  <span className="font-bold text-slate-900">
                    {data.latestResume.skillsCount} skills
                  </span>
                </div>
              </div>
            ) : (
              <div className="my-8 text-center space-y-3">
                <FileText className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-xs text-slate-500">No resumes analyzed yet.</p>
                <Link
                  to="/resume-upload"
                  className="inline-block text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Upload your first PDF →
                </Link>
              </div>
            )}
          </div>

          {data.latestResume && (
            <div className="pt-5 border-t border-slate-100 mt-6">
              <Link
                to={`/resume-upload`}
                className="w-full py-2 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs border border-slate-200 transition-colors flex items-center justify-center gap-1.5"
              >
                View Detailed Extraction & Evidence <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>

        {/* Application Status Funnel Chart */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs lg:col-span-2">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
            <div>
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                Application Pipeline Funnel
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Status breakdown of tracked opportunities</p>
            </div>
            <Link
              to="/applications"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
            >
              Open Tracker <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {data.metrics.totalApplications > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={STATUS_COLORS[entry.status] || '#6366f1'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex flex-col items-center justify-center text-center p-6 space-y-3">
              <CheckSquare className="w-10 h-10 text-slate-300" />
              <p className="text-xs text-slate-500">No applications tracked in your pipeline yet.</p>
              <Link
                to="/jobs"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Browse opportunities and track applications →
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Recent Applications Activity Table */}
      {data.recentApplications && data.recentApplications.length > 0 && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900 text-sm">Recent Application Activity</h3>
            <Link
              to="/applications"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View All ({data.metrics.totalApplications})
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentApplications.map((app) => (
                  <tr key={app._id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3 font-semibold text-slate-800">
                      {app.jobId?.title || 'Job Listing'}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{app.jobId?.company || 'Company'}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full font-semibold text-[10px] ${
                          app.status === 'Offer'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : app.status === 'Interviewing'
                            ? 'bg-sky-50 text-sky-700 border border-sky-200'
                            : app.status === 'Applied'
                            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {app.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-400">
                      {new Date(app.appliedDate || app.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
