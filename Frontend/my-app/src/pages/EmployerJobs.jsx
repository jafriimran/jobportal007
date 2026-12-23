import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

function getToken() {
  return localStorage.getItem('token')
}

async function request(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
      ...options.headers,
    },
  })
  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(data.message || 'Request failed')
  }
  return data
}

export default function EmployerJobs() {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    request('/api/jobs/mine')
      .then((data) => {
        if (!cancelled) setJobs(data.jobs)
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

  async function deleteJob(job) {
    if (!window.confirm(`Delete "${job.title}"?`)) return

    try {
      await request(`/api/jobs/${job.id}`, { method: 'DELETE' })
      setJobs((currentJobs) => currentJobs.filter((item) => item.id !== job.id))
    } catch (err) {
      setError(err.message)
    }
  }

  async function toggleStatus(job) {
    const status = job.status === 'open' ? 'closed' : 'open'
    try {
      const data = await request(`/api/jobs/${job.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      })
      setJobs((currentJobs) =>
        currentJobs.map((item) => (item.id === job.id ? data.job : item)),
      )
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <section className="jobs-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Employer dashboard</p>
          <h1>My jobs</h1>
        </div>
        <Link className="button" to="/employer/jobs/new">
          Post a job
        </Link>
      </div>

      {loading ? <p className="status">Loading jobs…</p> : null}
      {error ? <p className="form-error">{error}</p> : null}

      {!loading && !error && jobs.length === 0 ? (
        <div className="empty-state">
          <h2>No jobs posted yet</h2>
          <p>Create your first job to start finding candidates.</p>
          <Link className="button" to="/employer/jobs/new">
            Create job
          </Link>
        </div>
      ) : null}

      <div className="job-list">
        {jobs.map((job) => (
          <article className="job-card" key={job.id}>
            <div className="job-card-main">
              <div className="job-title-row">
                <h2>{job.title}</h2>
                <span className={`status-badge ${job.status}`}>
                  {job.status}
                </span>
              </div>
              <p className="job-company">{job.company}</p>
              <p>{job.location || 'Location not specified'} · {job.type}</p>
              {job.salary ? <p className="job-salary">{job.salary}</p> : null}
            </div>
            <div className="job-actions">
              <button
                type="button"
                className="button-secondary"
                onClick={() => toggleStatus(job)}
              >
                Mark {job.status === 'open' ? 'closed' : 'open'}
              </button>
              <Link
                className="button-secondary"
                to={`/employer/jobs/${job.id}/edit`}
              >
                Edit
              </Link>
              <Link
                className="button-secondary"
                to={`/employer/jobs/${job.id}/applications`}
              >
                Applicants
              </Link>
              <button
                type="button"
                className="button-danger"
                onClick={() => deleteJob(job)}
              >
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
