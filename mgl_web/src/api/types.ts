export interface TokenResponse {
  access_token: string | null
  token_type: string
  user_id: string
  phone: string
}

export interface ProfileLocation {
  state: string
  district: string
  town: string
  pinCode: string
}

export interface Profile {
  id: string
  phone: string
  fullName: string
  preferredLanguage: string | null
  photoUrl: string | null
  dateOfBirth: string | null
  gender: string | null
  location: ProfileLocation | null
  skills: string[]
  skillExperience: Record<string, string>
  preferredWorkLocation: string | null
  preferredWorkTypes: string[]
  willingToRelocate: boolean | null
  availability: string | null
  governmentIdType: string | null
  workerId: string | null
  verificationStatus: 'pending' | 'verified' | 'rejected'
  isEmployer: boolean
  isAdmin: boolean
  isAgent: boolean
  /** True when a field agent registered this worker on their behalf. */
  registeredByAgent: boolean
  /** "Let employers find me": opted in to employer worker search. Off by default. */
  discoverable?: boolean
  /** Signed download link to the worker's resume (PDF or .docx), or null if none. */
  resumeUrl?: string | null
  resumeFileName?: string | null
  resumeUploadedAt?: string | null
  createdAt: string
  updatedAt: string
}

export interface Job {
  id: string
  title: string
  description: string
  location: string
  skillsRequired: string[]
  wageMin: number
  wageMax: number
  wagePeriod: 'daily' | 'monthly'
  employerName: string
  distanceKm: number
  openings: number
  isUrgent: boolean
  /** Labelled demo job from the backend's sample data (shown with a Sample badge). */
  isSample?: boolean
  status: 'open' | 'closed'
  createdAt: string
}

export interface Application {
  id: string
  applicationId: string
  jobId: string
  profileId: string
  status: 'submitted' | 'under_review' | 'accepted' | 'rejected' | 'completed'
  appliedAt: string
  completedAt?: string | null
  /** The worker's side of the ratings, once the job is completed. */
  rating?: RatingState | null
}

export interface Rating {
  stars: number
  tags: string[]
  createdAt: string
}

/** Revealed ratings only. */
export interface RatingSummary {
  average: number | null
  count: number
  tags: { tag: string; count: number }[]
}

/** The viewer's side of one completed job's ratings. */
export interface RatingState {
  canRate: boolean
  rateBy: string | null
  revealed: boolean
  myRating: Rating | null
  /** Only once revealed: both sides rated, or the 14 days ended. */
  theirRating: Rating | null
}

/** A job the worker finished through MGL, as marked by the employer. */
export interface WorkHistoryEntry {
  applicationId: string
  jobTitle: string
  employerName: string
  location: string
  completedAt: string
  /** The employer's rating of the worker for this job, once revealed. */
  rating?: Rating | null
}

export interface Applicant {
  id: string
  applicationId: string
  jobId: string
  status: Application['status']
  appliedAt: string
  workerId: string | null
  fullName: string
  /** Contact masking: null until the employer accepts the application. */
  phone: string | null
  skills: string[]
  verificationStatus: Profile['verificationStatus']
  /** Null until accepted, like phone. */
  resumeUrl?: string | null
  resumeFileName?: string | null
  /** The worker has a resume, shown once the employer accepts. */
  hasResume?: boolean
  /** Jobs this worker finished through MGL, newest first. */
  workHistory?: WorkHistoryEntry[]
  /** The worker's revealed ratings from employers. */
  ratingSummary?: RatingSummary
  /** This employer's side of the ratings for this job, once completed. */
  rating?: RatingState | null
}

export interface EmployerProfile {
  id: string
  profileId: string
  companyName: string
  companyDescription: string
  website: string | null
  gstin: string | null
  contactName: string | null
  contactPhone: string | null
  city: string | null
  createdAt: string
}

export interface RecentRegistration {
  displayName: string
  skill: string | null
  locationState: string | null
  verificationStatus: Profile['verificationStatus']
}

export interface ReadinessItem {
  key: string
  label: string
  required: boolean
  typicalTime: string
  /** Extra guidance for this item, e.g. where to get it. */
  note?: string | null
  done: boolean
}

export interface ReadinessCountry {
  code: string
  name: string
}

export interface Readiness {
  /** The destination this checklist is for, e.g. 'AE'; 'GCC' is the general Gulf list. */
  country: string
  countryName: string
  intro: string
  /** Every destination the worker can pick, default first. Missing from older servers. */
  countries?: ReadinessCountry[]
  items: ReadinessItem[]
  /** 0-100; required items count double. Worked out by the server. */
  score: number
  updatedAt: string | null
}

export interface WorkerSearchResult {
  id: string
  workerId: string | null
  fullName: string
  skills: string[]
  locationTown: string | null
  locationDistrict: string | null
  locationState: string | null
  availability?: string | null
  verificationStatus: Profile['verificationStatus']
}

export interface Document {
  id: string
  profileId: string
  docType: 'id_proof' | 'certificate' | 'other'
  fileUrl: string
  status: Profile['verificationStatus']
  uploadedAt: string
}

export interface AdminDocument extends Document {
  workerId: string | null
  fullName: string
  phone: string
}

export interface AdminApplication {
  id: string
  applicationId: string
  jobId: string
  jobTitle: string
  profileId: string
  status: Application['status']
  appliedAt: string
  workerId: string | null
  fullName: string
  phone: string
}

export interface AgentWorkerInput {
  phone: string
  fullName: string
  skills: string[]
  location: ProfileLocation | null
}

export interface DigilockerStatus {
  enabled: boolean
  verified: boolean
  verifiedAt: string | null
  last4: string | null
  nameMatch: boolean | null
}

/** A worker with at least one job this employer marked completed. */
export interface PastHire {
  workerProfileId: string
  workerId: string | null
  fullName: string
  phone: string
  skills: string[]
  availability: string | null
  jobsCompleted: number
  lastJobTitle: string
  lastCompletedAt: string
  myLastRating: number | null
  /** Open jobs this worker has already been invited to. */
  invitedJobIds: string[]
}

/** An invite from an employer the worker finished a job for. */
export interface WorkerInvite {
  id: string
  job: Job
  invitedAt: string
}
