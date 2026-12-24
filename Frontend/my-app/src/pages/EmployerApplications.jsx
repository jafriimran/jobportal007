import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { apiRequest, downloadFile } from '../api'

function formatDate(value) {
  if (!value) return ''
  return new Date(value).toLocaleDateString(undefined, { timeZone: 'UTC' })
}

export default function EmployerApplications() {
  const { id } = useParams()
  const [job, setJob] = useState(null)
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [resumeError, setResumeError] = useState('')
  const [updatingApplicationId, setUpdatingApplicationId] = useState('')
  const [statusErrors, setStatusErrors] = useState({})

  async function downloadApplicantResume(applicant) {
    setResumeError('')
    try {
      await downloadFile(
        `/api/profile/resume/${applicant.id}`,
        applicant.resume.fileName
      )
    } catch (err) {
      setResumeError(err.message)
    }
  }

  async function updateApplicationStatus(applicationId, status) {
    setUpdatingApplicationId(applicationId)
    setStatusErrors((current) => ({ ...current, [applicationId]: '' }))

    try {
      const data = await apiRequest(`/api/applications/${applicationId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      setApplications((current) =>
        current.map((application) =>
          application.id === applicationId ? data.application : application
        )
      )
    } catch (err) {
      setStatusErrors((current) => ({ ...current, [applicationId]: err.message }))
    } finally {
      setUpdatingApplicationId('')
    }
  }

  useEffect(() => {
    let cancelled = false

    apiRequest(`/api/applications/jobs/${id}`)
      .then((data) => {
        if (cancelled) return
        setJob(data.job)
        setApplications(data.applications)
      })
      .catch((err) => {
        if (!cancelled) setError(err.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [id])

  return (
    <section className="jobs-page applications-page">
      <Link className="back-link" to="/employer/jobs">
        ← Back to my jobs
      </Link>

      {loading ? <p className="status">Loading applicants…</p> : null}
      {error ? <p className="form-error">{error}</p> : null}

      {!loading && !error ? (
        <>
          <div className="page-heading applicant-heading">
            <div>
              <p className="eyebrow">Employer dashboard · {job?.company}</p>
              <h1>Applicants</h1>
              <p className="applicant-subtitle">
                {job?.title} · {applications.length}{' '}
                {applications.length === 1 ? 'application' : 'applications'}
              </p>
            </div>
          </div>
          {resumeError ? <p className="form-error">{resumeError}</p> : null}

          {applications.length === 0 ? (
            <div className="empty-state">
              <h2>No applications yet</h2>
              <p>Applications for this role will appear here.</p>
            </div>
          ) : (
            <div className="application-list">
              {applications.map((application) => {
                const applicant = application.applicant
                return (
                  <article className="application-card employer-application" key={application.id}>
                    <div className="application-card-heading">
                      <div>
                        <p className="eyebrow">
                          Received {formatDate(application.createdAt)}
                        </p>
                        <h2>{applicant?.name || 'Applicant profile unavailable'}</h2>
                        {applicant?.email ? (
                          <a className="applicant-email" href={`mailto:${applicant.email}`}>
                            {applicant.email}
                          </a>
                        ) : null}
                      </div>
                      <div className="application-status-control">
                        <label htmlFor={`application-status-${application.id}`}>
                          Status
                        </label>
                        <select
                          id={`application-status-${application.id}`}
                          className={`application-status-select ${application.status}`}
                          value={application.status}
                          disabled={Boolean(updatingApplicationId)}
                          aria-describedby={
                            statusErrors[application.id]
                              ? `application-status-error-${application.id}`
                              : undefined
                          }
                          onChange={(event) =>
                            updateApplicationStatus(application.id, event.target.value)
                          }
                        >
                          <option value="applied">Applied</option>
                          <option value="reviewed">Reviewed</option>
                          <option value="shortlisted">Shortlisted</option>
                          <option value="rejected">Rejected</option>
                          <option value="hired">Hired</option>
                        </select>
                        {statusErrors[application.id] ? (
                          <p
                            className="form-error application-status-error"
                            id={`application-status-error-${application.id}`}
                            role="alert"
                          >
                            {statusErrors[application.id]}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    {applicant && (applicant.location || applicant.phone) ? (
                      <p className="application-meta">
                        {[applicant.location, applicant.phone].filter(Boolean).join(' · ')}
                      </p>
                    ) : null}
                    {applicant?.professionalSummary ? (
                      <p className="applicant-summary">{applicant.professionalSummary}</p>
                    ) : null}
                    {applicant?.skills?.length ? (
                      <div className="skill-list" aria-label="Applicant skills">
                        {applicant.skills.map((skill) => (
                          <span className="skill-chip" key={skill}>{skill}</span>
                        ))}
                      </div>
                    ) : null}
                    {applicant?.resume ? (
                      <button
                        className="button-secondary"
                        type="button"
                        onClick={() => downloadApplicantResume(applicant)}
                      >
                        Download resume
                      </button>
                    ) : null}
                    {application.coverLetter ? (
                      <div className="applicant-cover-letter">
                        <h3>Cover letter</h3>
                        <p>{application.coverLetter}</p>
                      </div>
                    ) : (
                      <p className="application-meta">No cover letter included.</p>
                    )}
                  </article>
                )
              })}
            </div>
          )}
        </>
      ) : null}
    </section>
  )
}
