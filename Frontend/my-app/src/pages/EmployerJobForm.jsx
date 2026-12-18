import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

const emptyJob = {
  title: '',
  company: '',
  location: '',
  description: '',
  type: 'full-time',
  salary: '',
  status: 'open',
}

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

export default function EmployerJobForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEditing = Boolean(id)
  const [job, setJob] = useState(emptyJob)
  const [loading, setLoading] = useState(isEditing)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isEditing) return

    request(`/api/jobs/${id}`)
      .then((data) => setJob(data.job))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [id, isEditing])

  function updateField(event) {
    const { name, value } = event.target
    setJob((currentJob) => ({ ...currentJob, [name]: value }))
  }

  async function submitJob(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      await request(isEditing ? `/api/jobs/${id}` : '/api/jobs', {
        method: isEditing ? 'PUT' : 'POST',
        body: JSON.stringify(job),
      })
      navigate('/employer/jobs', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <p className="status">Loading job…</p>
  }

  return (
    <section className="jobs-page form-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Employer dashboard</p>
          <h1>{isEditing ? 'Edit job' : 'Post a job'}</h1>
        </div>
      </div>

      <form className="job-form" onSubmit={submitJob}>
        {error ? <p className="form-error">{error}</p> : null}

        <label>
          Job title
          <input
            type="text"
            name="title"
            value={job.title}
            onChange={updateField}
            placeholder="Frontend Developer"
            required
          />
        </label>

        <label>
          Company
          <input
            type="text"
            name="company"
            value={job.company}
            onChange={updateField}
            placeholder="Proleed"
            required
          />
        </label>

        <div className="form-row">
          <label>
            Location
            <input
              type="text"
              name="location"
              value={job.location}
              onChange={updateField}
              placeholder="Remote or city"
            />
          </label>

          <label>
            Job type
            <select name="type" value={job.type} onChange={updateField}>
              <option value="full-time">Full-time</option>
              <option value="part-time">Part-time</option>
              <option value="contract">Contract</option>
              <option value="internship">Internship</option>
            </select>
          </label>
        </div>

        <div className="form-row">
          <label>
            Salary
            <input
              type="text"
              name="salary"
              value={job.salary}
              onChange={updateField}
              placeholder="$80k - $100k"
            />
          </label>

          <label>
            Status
            <select name="status" value={job.status} onChange={updateField}>
              <option value="open">Open</option>
              <option value="closed">Closed</option>
            </select>
          </label>
        </div>

        <label>
          Description
          <textarea
            name="description"
            value={job.description}
            onChange={updateField}
            rows="7"
            placeholder="Describe the role, responsibilities, and requirements."
            required
          />
        </label>

        <div className="form-actions">
          <button className="button" type="submit" disabled={submitting}>
            {submitting ? 'Saving…' : isEditing ? 'Save changes' : 'Publish job'}
          </button>
          <Link className="button-secondary" to="/employer/jobs">
            Cancel
          </Link>
        </div>
      </form>
    </section>
  )
}
