import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { Resume, SkillEvidence } from '../types';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { SkillBadge } from '../components/SkillBadge';
import {
  UploadCloud,
  FileText,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  RefreshCw,
  Trash2,
  Briefcase,
  Info,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

export const ResumeUploadPage: React.FC = () => {
  const navigate = useNavigate();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedResume, setSelectedResume] = useState<Resume | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [reanalyzing, setReanalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showFullText, setShowFullText] = useState(false);

  const fetchResumes = async () => {
    setLoading(true);
    try {
      const res = await api.resumes.getAll();
      setResumes(res.resumes);
      if (res.resumes.length > 0) {
        setSelectedResume(res.resumes[0]);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to fetch existing resumes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResumes();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setErrorMessage('Please select a valid PDF document (.pdf).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage('File size exceeds the 5 MB limit.');
      return;
    }

    setUploading(true);
    setErrorMessage(null);

    try {
      const res = await api.resumes.upload(file);
      setResumes([res.resume, ...resumes]);
      setSelectedResume(res.resume);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to upload and analyze resume.');
    } finally {
      setUploading(false);
      // Reset input value
      e.target.value = '';
    }
  };

  const handleReanalyze = async () => {
    if (!selectedResume) return;
    setReanalyzing(true);
    setErrorMessage(null);
    try {
      const res = await api.resumes.reanalyze(selectedResume._id);
      setSelectedResume(res.resume);
      setResumes(resumes.map((r) => (r._id === res.resume._id ? res.resume : r)));
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to re-analyze resume.');
    } finally {
      setReanalyzing(false);
    }
  };

  const handleDeleteResume = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this resume? This also purges the stored document.')) {
      return;
    }
    try {
      await api.resumes.delete(id);
      const remaining = resumes.filter((r) => r._id !== id);
      setResumes(remaining);
      setSelectedResume(remaining[0] || null);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to delete resume.');
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <LoadingSpinner message="Loading your resume profiles..." size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Resume Upload & ML Analysis
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Upload PDF resumes for automated entity extraction, category prediction, and skill evidence mapping.
        </p>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            onClick={() => setErrorMessage(null)}
            className="text-rose-500 hover:text-rose-700 font-bold"
          >
            ×
          </button>
        </div>
      )}

      {/* Upload Dropzone */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl border-2 border-dashed border-indigo-200 hover:border-indigo-400 transition-colors text-center">
        <input
          type="file"
          id="resume-file-input"
          accept=".pdf"
          onChange={handleFileUpload}
          disabled={uploading}
          className="hidden"
        />
        <label
          htmlFor="resume-file-input"
          className="cursor-pointer flex flex-col items-center justify-center space-y-3"
        >
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            {uploading ? (
              <LoadingSpinner size="md" message="" />
            ) : (
              <UploadCloud className="w-8 h-8" />
            )}
          </div>
          <div>
            <span className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">
              {uploading ? 'Processing & Extracting with ML...' : 'Click to upload a PDF resume'}
            </span>
            <p className="text-xs text-slate-400 mt-1">
              Supports standard PDF documents up to 5 MB. Text is extracted locally using PyMuPDF.
            </p>
          </div>
        </label>
      </div>

      {/* Resumes Selector Bar (if multiple uploaded) */}
      {resumes.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          <span className="text-xs font-semibold text-slate-400 shrink-0 uppercase">Select Resume:</span>
          {resumes.map((r) => (
            <button
              key={r._id}
              onClick={() => setSelectedResume(r)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                selectedResume?._id === r._id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              {r.originalFileName}
            </button>
          ))}
        </div>
      )}

      {/* Analysis Results View */}
      {selectedResume ? (
        <div className="space-y-6">
          {/* Top Banner: Predicted Role & Actions */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Supervised ML Prediction
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-150">
                  TF-IDF + Logistic Regression
                </span>
              </div>
              <h2 className="text-2xl font-extrabold text-slate-900">
                {selectedResume.analysisSummary?.predictedCategory || 'General Software Engineering'}
              </h2>
              {selectedResume.analysisSummary?.modelConfidence !== undefined && (
                <p className="text-xs text-indigo-600 font-medium mt-0.5">
                  Statistical Model Confidence:{' '}
                  {(selectedResume.analysisSummary.modelConfidence * 100).toFixed(1)}%
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => navigate(`/jobs?resumeId=${selectedResume._id}`)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-xs transition-colors"
              >
                <Briefcase className="w-3.5 h-3.5" />
                Find Matching Jobs
              </button>
              <button
                onClick={handleReanalyze}
                disabled={reanalyzing}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-medium text-xs border border-slate-200 transition-colors disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${reanalyzing ? 'animate-spin' : ''}`} />
                Re-Analyze
              </button>
              <button
                onClick={() => handleDeleteResume(selectedResume._id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 font-medium text-xs border border-rose-200 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>
          </div>

          {/* Model Disclaimer */}
          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-xs text-amber-900 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Model Interpretation Notice:</strong> Classifier confidence is statistical probability
              derived from vocabulary frequency in training data. It represents text classification into a job
              domain, <strong>not candidate qualification or hiring probability</strong>.
            </p>
          </div>

          {/* Warnings (if any) */}
          {selectedResume.analysisSummary?.warnings &&
            selectedResume.analysisSummary.warnings.length > 0 && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  Extraction Warnings:
                </div>
                <ul className="list-disc list-inside text-xs text-amber-700 space-y-0.5 pl-1">
                  {selectedResume.analysisSummary.warnings.map((w, idx) => (
                    <li key={idx}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

          {/* Extracted Skills & Contextual Evidence */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  Detected Skills with Contextual Evidence ({selectedResume.analysisSummary?.detectedSkills?.length || 0})
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Hover or inspect to verify exactly where and why each skill was identified in the resume text.
                </p>
              </div>
            </div>

            {selectedResume.analysisSummary?.detectedSkills &&
            selectedResume.analysisSummary.detectedSkills.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                {selectedResume.analysisSummary.detectedSkills.map((s, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl border border-slate-100 bg-slate-50/60 hover:bg-white hover:border-indigo-200 transition-all space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-800">{s.canonical}</span>
                      <span className="text-[10px] font-semibold uppercase px-2 py-0.5 bg-slate-200/60 text-slate-600 rounded">
                        {s.category}
                      </span>
                    </div>
                    {s.evidence && (
                      <p className="text-[11px] text-slate-500 italic bg-white p-2 rounded border border-slate-100">
                        "{s.evidence}"
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-4 text-center">
                No skills detected in this resume text.
              </p>
            )}
          </div>

          {/* Parsed Text Excerpt */}
          {selectedResume.extractedText && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-slate-900 text-sm">Extracted Resume Text Preview</h3>
                <button
                  onClick={() => setShowFullText(!showFullText)}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
                >
                  {showFullText ? (
                    <>
                      Show Less <ChevronUp className="w-3.5 h-3.5" />
                    </>
                  ) : (
                    <>
                      Expand Text <ChevronDown className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
              <div
                className={`text-xs text-slate-600 leading-relaxed font-mono bg-slate-50 p-4 rounded-xl border border-slate-100 overflow-hidden ${
                  showFullText ? 'max-h-none' : 'max-h-36'
                }`}
              >
                {selectedResume.extractedText}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
          <FileText className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="font-semibold text-slate-800 text-sm">No Resume Uploaded Yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Upload your resume PDF above to trigger automated text extraction, skill identification, and
            machine learning classification.
          </p>
        </div>
      )}
    </div>
  );
};
