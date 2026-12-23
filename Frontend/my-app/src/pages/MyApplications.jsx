import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiRequest } from '../api'

function formatDate(value) {
  if (!value) return ''
  return new Date(value).toLocaleDateString(undefined, { timeZone: 'UTC' })
}

function locationText(job) {
  const parts = [job.city, job.state, job.country].filter(Boolean)
  return parts.join(', ') || job.location || 'Location not specified'
}

export default function MyApplications() {
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    apiRequest('/api/applications/mine')
      .then((data) => {
        if (!cancelled) setApplications(data.applications)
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
  }, [])

  return (
    <section className="jobs-page applications-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Job seeker</p>
          <h1>My applications</h1>
          <p>Keep track of the roles you’ve applied for.</p>
        </div>
        <Link className="button" to="/jobs">
          Find a job
        </Link>
      </div>

      {loading ? <p className="status">Loading your applications…</p> : null}
      {error ? <p className="form-error">{error}</p> : null}

      {!loading && !error && applications.length === 0 ? (
        <div className="empty-state">
          <h2>Your next opportunity is out there</h2>
          <p>When you apply for a role, it will show up here.</p>
          <Link className="button" to="/jobs">
            Browse open jobs
          </Link>
        </div>
      ) : null}

      <div className="application-list">
        {applications.map((application) => {
          const job = application.job
          return (
            <article className="application-card" key={application.id}>
              <div className="application-card-heading">
                <div>
                  <p className="eyebrow">Applied {formatDate(application.createdAt)}</p>
                  <h2>
                    {job ? (
                      <Link to={`/jobs/${job.id}`}>{job.title}</Link>
                    ) : (
                      'This job is no longer available'
                    )}
                  </h2>
                  {job ? (
                    <p className="job-company">{job.company}</p>
                  ) : null}
                </div>
                <span className={`status-badge application-status ${application.status}`}>
                  {application.status}
                </span>
              </div>
              {job ? (
                <p className="application-meta">
                  {locationText(job)} · {job.type?.replace('-', ' ')} ·{' '}
                  {job.workplaceType?.replace('-', ' ')}
                  {job.status === 'closed' ? ' · Position closed' : ''}
                </p>
              ) : null}
              {application.coverLetter ? (
                <details className="cover-letter-details">
                  <summary>View your cover letter</summary>
                  <p>{application.coverLetter}</p>
                </details>
              ) : null}
            </article>
          )
        })}
      </div>
    </section>
  )
}
