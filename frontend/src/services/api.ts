import axios, { AxiosError } from 'axios';
import {
  User,
  Resume,
  Job,
  JobMatch,
  SavedJob,
  Application,
  DashboardSummary,
  AdminAnalytics,
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT token
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('skillmatch_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ error?: string; message?: string }>) => {
    const errorMsg =
      error.response?.data?.error ||
      error.response?.data?.message ||
      error.message ||
      'An unexpected error occurred';
    return Promise.reject(new Error(errorMsg));
  }
);

export const api = {
  auth: {
    login: async (credentials: { email: string; password: string }) => {
      const res = await apiClient.post<{ token: string; user: User }>('/auth/login', credentials);
      return res.data;
    },
    register: async (data: { name: string; email: string; password: string; role?: string }) => {
      const res = await apiClient.post<{ token: string; user: User }>('/auth/register', data);
      return res.data;
    },
    getMe: async () => {
      const res = await apiClient.get<{ user: User }>('/auth/me');
      return res.data;
    },
    updateProfile: async (data: Partial<User['profile']> & { name?: string }) => {
      const res = await apiClient.patch<{ user: User }>('/auth/profile', data);
      return res.data;
    },
  },

  resumes: {
    upload: async (file: File) => {
      const formData = new FormData();
      formData.append('resume', file);
      const res = await apiClient.post<{ message: string; resume: Resume; analysis: any }>(
        '/resumes/upload',
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      return res.data;
    },
    getAll: async () => {
      const res = await apiClient.get<{ resumes: Resume[] }>('/resumes');
      return res.data;
    },
    getById: async (id: string) => {
      const res = await apiClient.get<{ resume: Resume }>(`/resumes/${id}`);
      return res.data;
    },
    delete: async (id: string) => {
      const res = await apiClient.delete<{ message: string }>(`/resumes/${id}`);
      return res.data;
    },
    reanalyze: async (id: string) => {
      const res = await apiClient.post<{ message: string; resume: Resume; analysis: any }>(
        `/resumes/${id}/analyze`
      );
      return res.data;
    },
  },

  jobs: {
    getAll: async (params?: {
      page?: number;
      limit?: number;
      search?: string;
      category?: string;
      experienceLevel?: string;
      isRemote?: boolean;
    }) => {
      const res = await apiClient.get<{
        jobs: Job[];
        pagination: { total: number; page: number; limit: number; totalPages: number };
      }>('/jobs', { params });
      return res.data;
    },
    getById: async (id: string) => {
      const res = await apiClient.get<{ job: Job }>(`/jobs/${id}`);
      return res.data;
    },
    create: async (jobData: Partial<Job>) => {
      const res = await apiClient.post<{ message: string; job: Job }>('/jobs', jobData);
      return res.data;
    },
    update: async (id: string, jobData: Partial<Job>) => {
      const res = await apiClient.patch<{ message: string; job: Job }>(`/jobs/${id}`, jobData);
      return res.data;
    },
    delete: async (id: string) => {
      const res = await apiClient.delete<{ message: string }>(`/jobs/${id}`);
      return res.data;
    },
  },

  matches: {
    matchForResume: async (data: {
      resumeId?: string;
      resumeText?: string;
      topK?: number;
      semanticWeight?: number;
      skillWeight?: number;
    }) => {
      const res = await apiClient.post<{
        ranked_jobs: JobMatch[];
        total_evaluated: number;
        weights_applied: { semantic: number; skill: number };
        disclaimer: string;
      }>('/matches', data);
      return res.data;
    },
    getByResumeId: async (resumeId: string) => {
      const res = await apiClient.get<{
        resumeId: string;
        predictedRole?: string;
        ranked_jobs: JobMatch[];
        total_evaluated: number;
      }>(`/matches/${resumeId}`);
      return res.data;
    },
  },

  savedJobs: {
    getAll: async () => {
      const res = await apiClient.get<{ savedJobs: SavedJob[] }>('/saved-jobs');
      return res.data;
    },
    save: async (jobId: string) => {
      const res = await apiClient.post<{ message: string; savedJob: SavedJob }>(
        `/saved-jobs/${jobId}`
      );
      return res.data;
    },
    unsave: async (jobId: string) => {
      const res = await apiClient.delete<{ message: string }>(`/saved-jobs/${jobId}`);
      return res.data;
    },
  },

  applications: {
    getAll: async () => {
      const res = await apiClient.get<{ applications: Application[] }>('/applications');
      return res.data;
    },
    create: async (data: { jobId: string; status?: string; notes?: string }) => {
      const res = await apiClient.post<{ message: string; application: Application }>(
        '/applications',
        data
      );
      return res.data;
    },
    update: async (id: string, data: { status?: string; notes?: string }) => {
      const res = await apiClient.patch<{ message: string; application: Application }>(
        `/applications/${id}`,
        data
      );
      return res.data;
    },
    delete: async (id: string) => {
      const res = await apiClient.delete<{ message: string }>(`/applications/${id}`);
      return res.data;
    },
  },

  dashboard: {
    getSummary: async () => {
      const res = await apiClient.get<DashboardSummary>('/dashboard/summary');
      return res.data;
    },
  },

  admin: {
    getAnalytics: async () => {
      const res = await apiClient.get<AdminAnalytics>('/admin/analytics');
      return res.data;
    },
  },
};
