import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { Application, ApplicationStatus } from '../types';
import { LoadingSpinner } from '../components/LoadingSpinner';
import {
  CheckSquare,
  Clock,
  Briefcase,
  Trash2,
  Edit3,
  ExternalLink,
  Plus,
  AlertCircle,
  ChevronDown,
} from 'lucide-react';

const STATUS_OPTIONS: ApplicationStatus[] = [
  'Applied',
  'Interviewing',
  'Offer',
  'Rejected',
  'Withdrawn',
];

export const ApplicationTrackerPage: React.FC = () => {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [notesText, setNotesText] = useState('');

  const fetchApplications = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.applications.getAll();
      setApplications(res.applications);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch application records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  const handleStatusChange = async (id: string, newStatus: ApplicationStatus) => {
    try {
      const res = await api.applications.update(id, { status: newStatus });
      setApplications(applications.map((a) => (a._id === id ? res.application : a)));
    } catch (err: any) {
      alert(err.message || 'Failed to update application status.');
    }
  };

  const handleSaveNotes = async (id: string) => {
    try {
      const res = await api.applications.update(id, { notes: notesText });
      setApplications(applications.map((a) => (a._id === id ? res.application : a)));
      setEditingNotesId(null);
    } catch (err: any) {
      alert(err.message || 'Failed to update notes.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this tracked application?')) return;
    try {
      await api.applications.delete(id);
      setApplications(applications.filter((a) => a._id !== id));
    } catch (err: any) {
      alert(err.message || 'Failed to delete application.');
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <LoadingSpinner message="Loading your application tracker..." size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Application Tracker
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Organize, update, and manage your job applications across every interview stage.
          </p>
        </div>
        <Link
          to="/jobs"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-xs transition-colors self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          Find & Track More Jobs
        </Link>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
          {error}
        </div>
      )}

      {/* Applications List */}
      {applications.length > 0 ? (
        <div className="space-y-4">
          {applications.map((app) => (
            <div
              key={app._id}
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    {app.jobId?.title || 'Job Listing'}
                  </h3>
                  <div className="text-xs text-slate-500 mt-0.5">
                    <span className="font-semibold text-slate-700">
                      {app.jobId?.company || 'Company'}
                    </span>
                    <span className="mx-2">•</span>
                    <span>Applied on {new Date(app.appliedDate || app.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>

                {/* Status Dropdown */}
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <select
                      value={app.status}
                      onChange={(e) =>
                        handleStatusChange(app._id, e.target.value as ApplicationStatus)
                      }
                      className={`text-xs font-semibold px-3 py-1.5 rounded-lg border appearance-none pr-8 cursor-pointer focus:outline-none ${
                        app.status === 'Offer'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : app.status === 'Interviewing'
                          ? 'bg-sky-50 text-sky-700 border-sky-200'
                          : app.status === 'Applied'
                          ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          : 'bg-slate-50 text-slate-600 border-slate-200'
                      }`}
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>

                  <button
                    onClick={() => handleDelete(app._id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Delete record"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Notes Section */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                {editingNotesId === app._id ? (
                  <div className="space-y-2">
                    <textarea
                      value={notesText}
                      onChange={(e) => setNotesText(e.target.value)}
                      placeholder="Add notes about your interview, recruiter contact, or next steps..."
                      className="w-full p-2.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      rows={3}
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setEditingNotesId(null)}
                        className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleSaveNotes(app._id)}
                        className="px-3 py-1 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700"
                      >
                        Save Notes
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-slate-600">
                      <span className="font-semibold text-slate-700 mr-2">Interview Notes:</span>
                      {app.notes ? (
                        <span>{app.notes}</span>
                      ) : (
                        <span className="text-slate-400 italic">No notes added yet.</span>
                      )}
                    </div>
                    <button
                      onClick={() => {
                        setEditingNotesId(app._id);
                        setNotesText(app.notes || '');
                      }}
                      className="text-indigo-600 hover:text-indigo-700 font-semibold flex items-center gap-1 shrink-0"
                    >
                      <Edit3 className="w-3 h-3" />
                      Edit
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
          <CheckSquare className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="font-semibold text-slate-800 text-sm">No Tracked Applications</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            You haven't recorded any job applications yet. Browse active opportunities and click "Track
            Application" to build your pipeline.
          </p>
          <Link
            to="/jobs"
            className="inline-block px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
          >
            Find Jobs
          </Link>
        </div>
      )}
    </div>
  );
};
