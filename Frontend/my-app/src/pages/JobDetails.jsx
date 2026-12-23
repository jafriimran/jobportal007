import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { apiRequest } from '../api'
import { formatDate, formatSalary, locationText } from './JobList'
 
const typeLabels = {
  'full-time': 'Full-time',
  'part-time': 'Part-time',
  contract: 'Contract',
  internship: 'Internship',
}
 
const workplaceLabels = {
  remote: 'Remote',
  hybrid: 'Hybrid',
  'on-site': 'On-site',
}
 
export default function JobDetails() {
  const { id } = useParams()
  const { user } = useAuth()
  const [jobResult, setJobResult] = useState({ id: null, job: null, error: '' })
  const [applicationResult, setApplicationResult] = useState({
    id: null,
    application: null,
    error: '',
  })
  const [applicationSubmitting, setApplicationSubmitting] = useState(false)
  const [coverLetterInput, setCoverLetterInput] = useState({ id: null, value: '' })
  const [applicationFeedback, setApplicationFeedback] = useState({
    id: null,
    error: '',
    message: '',
  })

  const loading = jobResult.id !== id
  const job = jobResult.id === id ? jobResult.job : null
  const error = jobResult.id === id ? jobResult.error : ''
  const application = applicationResult.id === id ? applicationResult.application : null
  const applicationError =
    applicationResult.id === id ? applicationResult.error : ''
  const applicationLoading =
    user?.role === 'jobseeker' && applicationResult.id !== id
  const coverLetter = coverLetterInput.id === id ? coverLetterInput.value : ''
  const feedback =
    applicationFeedback.id === id ? applicationFeedback : { error: '', message: '' }

  useEffect(() => {
    let cancelled = false

    fetch(`/api/jobs/details/${id}`)
      .then(async (response) => {
        const data = await response.json().catch(() => ({}))
        if (!response.ok) {
          throw new Error(data.message || 'Could not load this job')
        }
        return data
      })
      .then((data) => {
        if (!cancelled) setJobResult({ id, job: data.job, error: '' })
      })
      .catch((err) => {
        if (!cancelled) setJobResult({ id, job: null, error: err.message })
      })

    if (user?.role === 'jobseeker') {
      apiRequest(`/api/applications/jobs/${id}/status`)
        .then((data) => {
          if (!cancelled) {
            setApplicationResult({ id, application: data, error: '' })
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setApplicationResult({ id, application: null, error: err.message })
          }
        })
    }

    return () => {
      cancelled = true
    }
  }, [id, user?.role])

  async function submitApplication(event) {
    event.preventDefault()
    setApplicationFeedback({ id, error: '', message: '' })
    setApplicationSubmitting(true)

    try {
      await apiRequest(`/api/applications/jobs/${id}`, {
        method: 'POST',
        body: JSON.stringify({ coverLetter }),
      })
      setApplicationResult({
        id,
        application: { applied: true },
        error: '',
      })
      setApplicationFeedback({
        id,
        error: '',
        message: 'Your application has been submitted.',
      })
    } catch (err) {
      setApplicationFeedback({ id, error: err.message, message: '' })
    } finally {
      setApplicationSubmitting(false)
    }
  }
 
  if (loading) {
    return <p className="status">Loading job…</p>
  }
 
  if (error || !job) {
    return (
<section className="jobs-page">
<p className="form-error">{error || 'Job not found'}</p>
<Link className="button-secondary" to="/jobs">
          Back to jobs
</Link>
</section>
    )
  }
 
  const salary = formatSalary(job)
 
  return (
<section className="jobs-page">
<Link className="button-secondary" to="/jobs">
        Back to jobs
</Link>
 
      <div className="page-heading job-details-heading">
<div>
<p className="eyebrow">{job.company}</p>
<h1>{job.title}</h1>
<p>
            {locationText(job)} · {typeLabels[job.type] || job.type} ·{' '}
            {workplaceLabels[job.workplaceType] || job.workplaceType}
</p>
</div>
</div>
 
      <dl className="job-details">
<dt>Category</dt>
<dd>{job.category || 'Not specified'}</dd>
 
        <dt>Salary</dt>
<dd>
          {salary || 'Not specified'}
          {job.salary && job.minSalary != null ? ` (${job.salary})` : ''}
</dd>
 
        <dt>Experience</dt>
<dd>
          {job.minExperience} – {job.maxExperience} years
</dd>
 
        <dt>Vacancies</dt>
<dd>{job.vacancies}</dd>
 
        <dt>Application deadline</dt>
<dd>
          {job.applicationDeadline
            ? formatDate(job.applicationDeadline)
            : 'Not specified'}
</dd>
 
        <dt>Posted</dt>
<dd>{formatDate(job.createdAt)}</dd>
 
        <dt>Required skills</dt>
<dd>{job.skills?.length ? job.skills.join(', ') : 'Not specified'}</dd>
 
        <dt>Description</dt>
<dd className="job-details-text">{job.description}</dd>
 
        <dt>Qualifications</dt>
<dd className="job-details-text">
          {job.qualifications || 'Not specified'}
</dd>
</dl>

      <section className="apply-card" aria-labelledby="apply-heading">
        <div>
          <p className="eyebrow">Take the next step</p>
          <h2 id="apply-heading">Interested in this role?</h2>
        </div>
        {user?.role === 'jobseeker' ? (
          applicationLoading ? (
            <p className="status">Checking your application…</p>
          ) : application?.applied ? (
            <div className="application-confirmation">
              <p className="success-message">You’ve already applied for this role.</p>
              <Link to="/applications">View my applications</Link>
            </div>
          ) : (
            <form className="apply-form" onSubmit={submitApplication}>
              {applicationError ? <p className="form-error">{applicationError}</p> : null}
              {feedback.error ? <p className="form-error">{feedback.error}</p> : null}
              {feedback.message ? <p className="success-message">{feedback.message}</p> : null}
              <label>
                Cover letter <span className="optional-label">Optional</span>
                <textarea
                  value={coverLetter}
                  onChange={(event) =>
                    setCoverLetterInput({ id, value: event.target.value })
                  }
                  rows="6"
                  maxLength={5000}
                  placeholder="Share a little about why you’re a good fit."
                />
              </label>
              <div className="apply-form-footer">
                <span>{coverLetter.length}/5000 characters</span>
                <button className="button" type="submit" disabled={applicationSubmitting}>
                  {applicationSubmitting ? 'Submitting…' : 'Submit application'}
                </button>
              </div>
            </form>
          )
        ) : user ? (
          <p className="status">Sign in as a job seeker to apply for this role.</p>
        ) : (
          <p className="status">
            <Link to="/login">Log in</Link> or <Link to="/register">create a job seeker account</Link> to apply.
          </p>
        )}
      </section>
</section>
  )
}