import { lazy, Suspense, useEffect, useRef } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { pageTitle } from './lib/pageTitles'
import { clearServerHead } from './lib/seo'
import { Landing } from './routes/Landing'
import { JobList } from './routes/worker/JobList'
import { JobDetail } from './routes/worker/JobDetail'
import { NotFound } from './routes/NotFound'
import { WorkerRoute, EmployerRoute, AdminRoute, AgentRoute } from './components/ProtectedRoute'

// Public pages that search engines and most visitors land on load with the app; the rest (sign-in
// with Firebase, the portals, demos) load when first visited, so the job pages download less.
const WorkerLogin = lazy(() => import('./routes/worker/WorkerLogin').then((m) => ({ default: m.WorkerLogin })))
const MyApplications = lazy(() => import('./routes/worker/MyApplications').then((m) => ({ default: m.MyApplications })))
const WorkerProfile = lazy(() => import('./routes/worker/WorkerProfile').then((m) => ({ default: m.WorkerProfile })))
const DigilockerResult = lazy(() => import('./routes/worker/DigilockerResult').then((m) => ({ default: m.DigilockerResult })))
const OverseasReadiness = lazy(() => import('./routes/worker/Readiness').then((m) => ({ default: m.OverseasReadiness })))
const EmployerLogin = lazy(() => import('./routes/employer/EmployerLogin').then((m) => ({ default: m.EmployerLogin })))
const Dashboard = lazy(() => import('./routes/employer/Dashboard').then((m) => ({ default: m.Dashboard })))
const JobForm = lazy(() => import('./routes/employer/JobForm').then((m) => ({ default: m.JobForm })))
const JobApplicants = lazy(() => import('./routes/employer/JobApplicants').then((m) => ({ default: m.JobApplicants })))
const CompanyProfile = lazy(() => import('./routes/employer/EmployerPortal').then((m) => ({ default: m.CompanyProfile })))
const PastHires = lazy(() => import('./routes/employer/PastHires').then((m) => ({ default: m.PastHires })))
const EmployerPortal = lazy(() => import('./routes/employer/EmployerPortal').then((m) => ({ default: m.EmployerPortal })))
const AdminLogin = lazy(() => import('./routes/admin/AdminLogin').then((m) => ({ default: m.AdminLogin })))
const DocumentReview = lazy(() => import('./routes/admin/DocumentReview').then((m) => ({ default: m.DocumentReview })))
const ApplicationReview = lazy(() => import('./routes/admin/ApplicationReview').then((m) => ({ default: m.ApplicationReview })))
const AgentManagement = lazy(() => import('./routes/admin/AgentManagement').then((m) => ({ default: m.AgentManagement })))
const AgentLogin = lazy(() => import('./routes/agent/AgentLogin').then((m) => ({ default: m.AgentLogin })))
const AgentPortal = lazy(() => import('./routes/agent/AgentPortal').then((m) => ({ default: m.AgentPortal })))
const AgentAppDemo = lazy(() => import('./routes/demo/AgentAppDemo').then((m) => ({ default: m.AgentAppDemo })))
const FraudDetectionDemo = lazy(() => import('./routes/demo/FraudDetectionDemo').then((m) => ({ default: m.FraudDetectionDemo })))
const GovtDashboardDemo = lazy(() => import('./routes/demo/GovtDashboardDemo').then((m) => ({ default: m.GovtDashboardDemo })))
const AiMatchingDemo = lazy(() => import('./routes/demo/AiMatchingDemo').then((m) => ({ default: m.AiMatchingDemo })))

function DocumentTitle() {
  const { pathname } = useLocation()
  const firstPath = useRef(pathname)
  useEffect(() => {
    const title = pageTitle(pathname)
    // The server may have filled in the first page's tags (job pages): keep them until the page
    // replaces them. Any later route change clears them.
    const serverHead =
      pathname === firstPath.current && document.head.querySelector('[data-server-head]') !== null
    if (!serverHead) {
      clearServerHead()
      document.title = title
    }
    window.mglAnalytics?.pageView(pathname, title)
    window.mglChat?.route(pathname)
  }, [pathname])
  return null
}

export default function App() {
  return (
    <>
      <DocumentTitle />
      {/* Blank, full height: these pages are behind sign-in or not indexed, and it avoids a flash. */}
      <Suspense fallback={<div className="min-h-screen bg-page" />}>
      <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<WorkerLogin />} />
      {/* Public: anyone can browse jobs; applying needs a worker sign-in. */}
      <Route path="/jobs" element={<JobList />} />
      {/* Public: anyone can browse jobs; applying needs a worker sign-in. */}
      <Route path="/jobs/:jobId" element={<JobDetail />} />
      <Route
        path="/applications"
        element={
          <WorkerRoute>
            <MyApplications />
          </WorkerRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <WorkerRoute>
            <WorkerProfile />
          </WorkerRoute>
        }
      />
      <Route
        path="/worker/readiness"
        element={
          <WorkerRoute>
            <OverseasReadiness />
          </WorkerRoute>
        }
      />
      <Route
        path="/worker/verify/digilocker"
        element={
          <WorkerRoute>
            <DigilockerResult />
          </WorkerRoute>
        }
      />

      <Route path="/employer/login" element={<EmployerLogin />} />
      <Route
        path="/employer"
        element={
          <EmployerRoute>
            <Dashboard />
          </EmployerRoute>
        }
      />
      <Route
        path="/employer/jobs/new"
        element={
          <EmployerRoute>
            <JobForm />
          </EmployerRoute>
        }
      />
      <Route
        path="/employer/jobs/:jobId"
        element={
          <EmployerRoute>
            <JobForm />
          </EmployerRoute>
        }
      />
      <Route
        path="/employer/jobs/:jobId/applicants"
        element={
          <EmployerRoute>
            <JobApplicants />
          </EmployerRoute>
        }
      />
      <Route
        path="/employer/company"
        element={
          <EmployerRoute>
            <CompanyProfile />
          </EmployerRoute>
        }
      />
      <Route
        path="/employer/past-hires"
        element={
          <EmployerRoute>
            <PastHires />
          </EmployerRoute>
        }
      />
      <Route
        path="/employer/workers"
        element={
          <EmployerRoute>
            <EmployerPortal />
          </EmployerRoute>
        }
      />
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route
        path="/admin/documents"
        element={
          <AdminRoute>
            <DocumentReview />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/applications"
        element={
          <AdminRoute>
            <ApplicationReview />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/agents"
        element={
          <AdminRoute>
            <AgentManagement />
          </AdminRoute>
        }
      />
      <Route path="/agent/login" element={<AgentLogin />} />
      <Route
        path="/agent"
        element={
          <AgentRoute>
            <AgentPortal />
          </AgentRoute>
        }
      />
      <Route path="/demo/agent-app" element={<AgentAppDemo />} />
      <Route path="/demo/fraud-detection" element={<FraudDetectionDemo />} />
      <Route path="/demo/govt-dashboard" element={<GovtDashboardDemo />} />
      <Route path="/demo/ai-matching" element={<AiMatchingDemo />} />
      {/* The old GCC demo is now the real worker checklist; /worker/gulf-readiness was its first
          address, from when only the Gulf was covered, and is still linked from outside. */}
      <Route path="/demo/gcc-overseas" element={<Navigate to="/worker/readiness" replace />} />
      <Route path="/worker/gulf-readiness" element={<Navigate to="/worker/readiness" replace />} />

      <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
    </>
  )
}
