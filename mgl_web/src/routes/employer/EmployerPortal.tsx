import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { apiErrorMessage, getEmployerProfile, searchWorkers, updateEmployerProfile } from '../../api/client'
import { PortalLayout } from '../../components/PortalLayout'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ErrorBanner } from '../../components/ui/ErrorBanner'
import { Field } from '../../components/ui/Field'
import { TextField } from '../../components/ui/TextField'
import type { EmployerProfile } from '../../api/types'
import { AVAILABILITY_OPTIONS, availabilityLabel, type Availability } from '../../lib/availability'
import { cleanGstin, gstinProblem } from '../../lib/gstin'
import { employerNavItems } from './nav'

type Tab = 'search' | 'company'

function SearchWorkersTab() {
  const [skill, setSkill] = useState('')
  const [location, setLocation] = useState('')
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const [availability, setAvailability] = useState<Availability | ''>('')
  const [hasSearched, setHasSearched] = useState(false)

  const searchMutation = useMutation({
    mutationFn: () => searchWorkers({ skill, location, verifiedOnly, availability }),
  })

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setHasSearched(true)
    searchMutation.mutate()
  }

  return (
    <Card className="p-6">
      <form onSubmit={onSearch} className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <TextField
          label="Skill"
          placeholder="e.g. Mason"
          value={skill}
          onChange={(e) => setSkill(e.target.value)}
        />
        <TextField
          label="Location"
          placeholder="e.g. Chennai"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
        />
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-text">Can start</span>
          <select
            className="h-14 px-4 rounded-lg border border-border bg-background text-text focus:outline-none focus:border-primary"
            value={availability}
            onChange={(e) => setAvailability(e.target.value as Availability | '')}
          >
            <option value="">Any time</option>
            {AVAILABILITY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={verifiedOnly}
            onChange={(e) => setVerifiedOnly(e.target.checked)}
          />
          <span className="text-sm text-text">Verified only</span>
        </label>
        <Button type="submit" disabled={searchMutation.isPending} className="w-fit">
          {searchMutation.isPending ? 'Searching…' : 'Search Workers'}
        </Button>
      </form>

      {searchMutation.isError && <ErrorBanner message="Couldn't search workers. Try again." />}

      <div className="flex flex-col gap-2">
        {searchMutation.data?.map((worker) => (
          <Card key={worker.id} className="flex items-center justify-between gap-4">
            <div>
              <p className="font-semibold text-text">{worker.fullName || 'Unnamed worker'}</p>
              <p className="text-sm text-text-muted">
                {[worker.locationTown, worker.locationDistrict, worker.locationState]
                  .filter(Boolean)
                  .join(', ') || 'No location set'}{' '}
                · {worker.workerId ?? 'No worker ID yet'}
              </p>
              {worker.skills.length > 0 && (
                <p className="text-sm text-text-muted">{worker.skills.join(', ')}</p>
              )}
              {availabilityLabel(worker.availability) && (
                <p className="text-sm text-text-muted">Can start: {availabilityLabel(worker.availability)}</p>
              )}
            </div>
            <Badge status={worker.verificationStatus} />
          </Card>
        ))}
      </div>
      {hasSearched && searchMutation.data && searchMutation.data.length === 0 && (
        <p className="text-text-muted">
          No workers match those filters yet. Workers appear here once they choose to be found by
          employers.
        </p>
      )}
      {!hasSearched && (
        <p className="text-text-muted">Search by skill, location or start date to browse the worker pool.</p>
      )}
    </Card>
  )
}

const companyValues = (company?: EmployerProfile) => ({
  companyName: company?.companyName ?? '',
  companyDescription: company?.companyDescription ?? '',
  website: company?.website ?? '',
  gstin: company?.gstin ?? '',
  contactName: company?.contactName ?? '',
  contactPhone: company?.contactPhone ?? '',
  city: company?.city ?? '',
})
type CompanyValues = ReturnType<typeof companyValues>

function RegisterCompanyTab() {
  const queryClient = useQueryClient()
  const { data: company, isError } = useQuery({
    queryKey: ['employer-me'],
    queryFn: getEmployerProfile,
  })

  // Only what the employer changed. Everything else follows the saved profile.
  const [edits, setEdits] = useState<Partial<CompanyValues>>({})
  const values: CompanyValues = { ...companyValues(company), ...edits }
  const set = (change: Partial<CompanyValues>) => setEdits((current) => ({ ...current, ...change }))
  const { companyName, companyDescription, website, gstin, contactName, contactPhone, city } = values
  const [gstinTouched, setGstinTouched] = useState(false)

  const alreadyRegistered = Boolean(company?.companyName)
  const gstinIssue = gstin ? gstinProblem(gstin) : null
  // Don't complain about length while they're still typing.
  const showGstinIssue = Boolean(gstinIssue) && (gstin.length >= 15 || gstinTouched)

  const mutation = useMutation({
    mutationFn: (submitted: { values: CompanyValues; edits: Partial<CompanyValues> }) =>
      updateEmployerProfile(submitted.values),
    onSuccess: (saved, submitted) => {
      queryClient.setQueryData(['employer-me'], saved)
      void queryClient.invalidateQueries({ queryKey: ['employer-me'] })
      // Keep anything typed while the save was on its way.
      setEdits((current) => (current === submitted.edits ? {} : current))
    },
  })

  return (
    <Card className="p-6 max-w-xl mx-auto flex flex-col gap-5">
      {isError && <ErrorBanner message="Couldn't load your company profile. Try refreshing the page." />}
      <h2 className="text-lg font-bold text-primary text-center">Register Your Company</h2>

      <Field label="Company name">
        <TextField
          value={companyName}
          onChange={(e) => set({ companyName: e.target.value })}
          placeholder="e.g. Prestige Constructions Pvt Ltd"
        />
      </Field>

      <Field label="GSTIN">
        <TextField
          value={gstin}
          onChange={(e) => set({ gstin: cleanGstin(e.target.value) })}
          onBlur={() => setGstinTouched(true)}
          placeholder="27AAPFU0939F1ZV"
          maxLength={20}
          aria-invalid={showGstinIssue}
          aria-describedby="gstin-help"
        />
      </Field>
      <p id="gstin-help" className={`-mt-3 text-xs text-center ${showGstinIssue ? 'text-danger' : 'text-text-muted'}`}>
        {showGstinIssue ? gstinIssue : 'Optional. 15-character GST identification number, checked for typos.'}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Contact name">
          <TextField value={contactName} onChange={(e) => set({ contactName: e.target.value })} placeholder="HR Manager name" />
        </Field>
        <Field label="Phone">
          <TextField value={contactPhone} onChange={(e) => set({ contactPhone: e.target.value })} placeholder="+91…" />
        </Field>
      </div>

      <Field label="City">
        <TextField value={city} onChange={(e) => set({ city: e.target.value })} placeholder="e.g. Bengaluru" />
      </Field>

      <label className="flex flex-col gap-1">
        <span className="text-xs font-bold tracking-widest text-text-muted uppercase text-center">Description</span>
        <textarea
          className="min-h-28 px-4 py-2 rounded-lg border border-border bg-background text-text focus:outline-none focus:border-primary"
          value={companyDescription}
          onChange={(e) => set({ companyDescription: e.target.value })}
        />
      </label>

      <Field label="Website">
        <TextField value={website} onChange={(e) => set({ website: e.target.value })} placeholder="https://…" />
      </Field>

      <Button
        onClick={() => mutation.mutate({ values, edits })}
        disabled={mutation.isPending || !company || !companyName.trim() || Boolean(gstinIssue)}
        variant={alreadyRegistered ? 'primary' : 'secondary'}
        className={`self-center ${alreadyRegistered ? '' : 'bg-accent text-primary hover:opacity-90'}`}
      >
        {mutation.isPending
          ? 'Saving…'
          : alreadyRegistered
            ? 'Save changes'
            : 'Register & Start Free Trial'}
      </Button>
      {mutation.isSuccess && <p className="text-sm text-success text-center">Saved.</p>}
      {mutation.isError && (
        <ErrorBanner message={apiErrorMessage(mutation.error, "Couldn't save your company profile. Try again.")} />
      )}
    </Card>
  )
}

/** /employer/company: the company profile on its own. */
export function CompanyProfile() {
  return (
    <PortalLayout title="Hire workers" homeTo="/employer" navItems={employerNavItems}>
      <h1 className="text-2xl font-bold text-text mb-1">Company profile</h1>
      <p className="text-text-muted mb-4">Workers see your company name on every job you post.</p>
      <RegisterCompanyTab />
    </PortalLayout>
  )
}

/** /employer/workers: worker search next to the company profile. */
export function EmployerPortal() {
  const [tab, setTab] = useState<Tab>('search')

  return (
    <PortalLayout title="Hire workers" homeTo="/employer" navItems={employerNavItems}>
      <h1 className="text-2xl font-bold text-text mb-1">Employer Portal</h1>
      <p className="text-text-muted mb-4">
        Search workers who have chosen to be found by employers. You see their name, skills, town,
        start date and MGL ID; their phone number stays private.
      </p>

      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setTab('search')}
          className={`flex-1 h-12 rounded-lg font-semibold flex items-center justify-center gap-2 ${
            tab === 'search' ? 'bg-primary text-text-inverse' : 'bg-background border border-border text-text'
          }`}
        >
          🔍 Search Workers
        </button>
        <button
          onClick={() => setTab('company')}
          className={`flex-1 h-12 rounded-lg font-semibold flex items-center justify-center gap-2 ${
            tab === 'company' ? 'bg-primary text-text-inverse' : 'bg-background border border-border text-text'
          }`}
        >
          🏢 Register Company
        </button>
      </div>

      {tab === 'search' ? <SearchWorkersTab /> : <RegisterCompanyTab />}
    </PortalLayout>
  )
}
