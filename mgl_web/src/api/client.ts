import axios from 'axios'
import { API_BASE_URL } from '../lib/config'
import { isSignedIn, markSignedOut } from '../lib/session'
import type { Availability } from '../lib/availability'
import type {
  AdminApplication,
  AgentWorkerInput,
  AdminDocument,
  Applicant,
  Application,
  DigilockerStatus,
  Document,
  EmployerProfile,
  Readiness,
  Job,
  Profile,
  RecentRegistration,
  TokenResponse,
  WorkerSearchResult,
  WorkHistoryEntry,
  RatingSummary,
  PastHire,
  WorkerInvite,
} from './types'

// The session is an HttpOnly cookie the browser sends by itself: the site and the API share one
// origin in production (nginx), and in dev Vite proxies /api to the backend.
export const http = axios.create({ baseURL: API_BASE_URL })

http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401 && isSignedIn()) {
      markSignedOut()
      if (typeof window !== 'undefined' && window.location.pathname !== '/') {
        window.location.assign('/')
      }
    }
    return Promise.reject(error)
  },
)

// ---- Auth ----

// Exchanges a Firebase phone-auth ID token (see lib/phoneAuth.ts) for the backend's session, which
// the backend sets as an HttpOnly cookie (useCookie) rather than returning the token.
export const verifyFirebaseToken = (idToken: string) =>
  http
    .post<TokenResponse>('/api/auth/firebase/verify', { idToken, useCookie: true })
    .then((r) => r.data)

// Only the backend can clear the HttpOnly session cookie.
export const logoutSession = () => http.post('/api/auth/logout').then(() => undefined)

// ---- Profile ----

export const getMyProfile = () => http.get<Profile>('/api/profile/me').then((r) => r.data)

export const selectEmployerRole = () =>
  http.post<Profile>('/api/profile/me/role', { role: 'employer' }).then((r) => r.data)

export const updateMyProfile = (payload: Partial<Profile>) =>
  http.put<Profile>('/api/profile/me', payload).then((r) => r.data)

export const completeRegistration = () =>
  http.post<Profile>('/api/profile/me/complete-registration').then((r) => r.data)

// ---- Aadhaar verification through DigiLocker ----

export const digilockerStatusKey = ['digilocker-status']

const DIGILOCKER_OFF: DigilockerStatus = {
  enabled: false,
  verified: false,
  verifiedAt: null,
  last4: null,
  nameMatch: null,
}

// A backend without the DigiLocker endpoints (404) counts as "feature off".
export const getDigilockerStatus = () =>
  http
    .get<DigilockerStatus>('/api/digilocker/status')
    .then((r) => r.data)
    .catch((error) => {
      if (axios.isAxiosError(error) && error.response?.status === 404) return DIGILOCKER_OFF
      throw error
    })

export const startDigilockerVerification = () =>
  http.post<{ authorizeUrl: string }>('/api/digilocker/start').then((r) => r.data.authorizeUrl)

export const getRecentRegistrations = () =>
  http.get<RecentRegistration[]>('/api/profile/recent-registrations').then((r) => r.data)

export const lookupWorker = (workerId: string) =>
  http
    .get<RecentRegistration>('/api/profile/lookup', { params: { worker_id: workerId } })
    .then((r) => r.data)

// ---- Documents ----

export const listDocuments = () => http.get<Document[]>('/api/documents').then((r) => r.data)

export const uploadDocument = (docType: string, file: File) => {
  const form = new FormData()
  form.append('doc_type', docType)
  form.append('file', file)
  return http.post<Document>('/api/documents', form).then((r) => r.data)
}

export const deleteDocument = (id: string) => http.delete(`/api/documents/${id}`).then(() => undefined)

export const getMyWorkHistory = () =>
  http.get<WorkHistoryEntry[]>('/api/profile/me/work-history').then((r) => r.data)

// ---- Ratings ----

export interface RatingInput {
  stars: number
  tags: string[]
}

/** The worker rates the employer after a completed job. */
export const rateEmployer = (applicationId: string, rating: RatingInput) =>
  http.post<Application>(`/api/applications/${applicationId}/rating`, rating).then((r) => r.data)

/** The employer rates the worker after a completed job. */
export const rateWorker = (applicationId: string, rating: RatingInput) =>
  http.post<Applicant>(`/api/employer/applications/${applicationId}/rating`, rating).then((r) => r.data)

export const getMyWorkerRating = () => http.get<RatingSummary>('/api/profile/me/rating').then((r) => r.data)

export const getMyEmployerRating = () => http.get<RatingSummary>('/api/employer/me/rating').then((r) => r.data)

/** Signed-in workers only. */
export const getEmployerRating = (jobId: string) =>
  http.get<RatingSummary>(`/api/jobs/${jobId}/employer-rating`).then((r) => r.data)

// ---- Past hires and invites ----

export const listPastHires = () => http.get<PastHire[]>('/api/employer/past-hires').then((r) => r.data)

export const inviteToJob = (jobId: string, workerProfileId: string) =>
  http.post(`/api/employer/jobs/${jobId}/invites`, { workerProfileId }).then((r) => r.data)

export const listMyInvites = () => http.get<WorkerInvite[]>('/api/invites/me').then((r) => r.data)

export const dismissInvite = (inviteId: string) =>
  http.post(`/api/invites/${inviteId}/dismiss`).then(() => undefined)

// ---- Resume (worker) ----

// Without a country the server uses the one the worker last saved, or the general Gulf list.
export const getReadiness = (country?: string) =>
  http
    .get<Readiness>('/api/profile/me/readiness', { params: country ? { country } : undefined })
    .then((r) => r.data)

export const saveReadiness = (country: string, done: string[]) =>
  http.put<Readiness>('/api/profile/me/readiness', { done }, { params: { country } }).then((r) => r.data)

export const uploadResume = (file: File) => {
  const form = new FormData()
  form.append('file', file)
  return http.post<Profile>('/api/profile/me/resume', form).then((r) => r.data)
}

export const deleteResume = () => http.delete<Profile>('/api/profile/me/resume').then((r) => r.data)

// ---- Jobs (public / worker) ----

export const listJobs = () => http.get<Job[]>('/api/jobs').then((r) => r.data)

export const getJob = (jobId: string) => http.get<Job>(`/api/jobs/${jobId}`).then((r) => r.data)

// ---- Applications (worker) ----

export const listMyApplications = () =>
  http.get<Application[]>('/api/applications/me').then((r) => r.data)

export const applyToJob = (jobId: string) =>
  http.post<Application>('/api/applications', { jobId }).then((r) => r.data)

// ---- Employer ----

export const getEmployerProfile = () =>
  http.get<EmployerProfile>('/api/employer/me').then((r) => r.data)

export const updateEmployerProfile = (payload: Partial<EmployerProfile>) =>
  http.put<EmployerProfile>('/api/employer/me', payload).then((r) => r.data)

export interface JobCreateInput {
  title: string
  description?: string
  location?: string
  skillsRequired?: string[]
  wageMin?: number
  wageMax?: number
  wagePeriod?: 'daily' | 'monthly'
  openings?: number
  isUrgent?: boolean
}

export const listMyJobs = () => http.get<Job[]>('/api/employer/jobs').then((r) => r.data)

export interface WorkerSearchParams {
  skill?: string
  location?: string
  verifiedOnly?: boolean
  availability?: Availability | ''
}

export const searchWorkers = (params: WorkerSearchParams) =>
  http
    .get<WorkerSearchResult[]>('/api/employer/workers', {
      params: {
        skill: params.skill || undefined,
        location: params.location || undefined,
        verified_only: params.verifiedOnly || undefined,
        availability: params.availability || undefined,
      },
    })
    .then((r) => r.data)

export const createJob = (payload: JobCreateInput) =>
  http.post<Job>('/api/employer/jobs', payload).then((r) => r.data)

export const updateJob = (jobId: string, payload: Partial<JobCreateInput & { status: Job['status'] }>) =>
  http.patch<Job>(`/api/employer/jobs/${jobId}`, payload).then((r) => r.data)

export const listApplicants = (jobId: string) =>
  http.get<Applicant[]>(`/api/employer/jobs/${jobId}/applicants`).then((r) => r.data)

export const updateApplicantStatus = (applicationId: string, status: Application['status']) =>
  http
    .patch<Applicant>(`/api/employer/applications/${applicationId}`, { status })
    .then((r) => r.data)

// ---- Admin ----

export const listAllDocuments = () =>
  http.get<AdminDocument[]>('/api/admin/documents').then((r) => r.data)

export const updateAdminDocumentStatus = (documentId: string, status: Document['status']) =>
  http.patch<AdminDocument>(`/api/admin/documents/${documentId}`, { status }).then((r) => r.data)

export const listAllApplications = () =>
  http.get<AdminApplication[]>('/api/admin/applications').then((r) => r.data)

export const updateAdminApplicationStatus = (
  applicationId: string,
  status: Application['status'],
) =>
  http
    .patch<AdminApplication>(`/api/admin/applications/${applicationId}`, { status })
    .then((r) => r.data)

// ---- Agents ----
// Field agents register workers on their behalf; the worker can later sign in with the same
// number and carries on with that profile.

export const registerWorker = (payload: AgentWorkerInput) =>
  http.post<Profile>('/api/agent/workers', payload).then((r) => r.data)

export const listMyRegistrations = () => http.get<Profile[]>('/api/agent/workers').then((r) => r.data)

// ---- Admin: agents ----

export const listAgents = () => http.get<Profile[]>('/api/admin/agents').then((r) => r.data)

export const grantAgent = (phone: string) =>
  http.post<Profile>('/api/admin/agents', { phone }).then((r) => r.data)

export const revokeAgent = (profileId: string) => http.delete(`/api/admin/agents/${profileId}`)

/** The backend's `detail` message for a failed request, if it sent a readable one. */
export function apiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail
    if (typeof detail === 'string') return detail
    if (Array.isArray(detail) && typeof detail[0]?.msg === 'string') {
      return detail[0].msg.replace(/^Value error, /, '')
    }
  }
  return fallback
}
