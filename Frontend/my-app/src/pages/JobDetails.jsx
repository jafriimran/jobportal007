import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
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
  const [job, setJob] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
 
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
 
    fetch(`/api/jobs/details/${id}`)
      .then(async (response) => {
        const data = await response.json().catch(() => ({}))
        if (!response.ok) {
          throw new Error(data.message || 'Could not load this job')
        }
        return data
      })
      .then((data) => {
        if (!cancelled) setJob(data.job)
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
</section>
  )
}