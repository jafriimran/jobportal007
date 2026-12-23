import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
 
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
 
export function locationText(job) {
  const parts = [job.city, job.state, job.country].filter(Boolean)
  return parts.join(', ') || job.location || 'Location not specified'
}
 
export function formatSalary(job) {
  const hasRange = job.minSalary != null || job.maxSalary != null
  if (!hasRange) return job.salary || ''
 
  const amount = (value) =>
    Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 })
 
  let range
  if (job.minSalary != null && job.maxSalary != null) {
    range = `${amount(job.minSalary)} – ${amount(job.maxSalary)}`
  } else if (job.minSalary != null) {
    range = `From ${amount(job.minSalary)}`
  } else {
    range = `Up to ${amount(job.maxSalary)}`
  }
 
  const period = job.salaryType === 'hourly' ? 'per hour' : 'per year'
  return `${job.currency || ''} ${range} ${period}`.trim()
}
 
export function formatDate(value) {
  if (!value) return ''
  return new Date(value).toLocaleDateString(undefined, { timeZone: 'UTC' })
}
 
export default function JobList() {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [location, setLocation] = useState('')
  const [category, setCategory] = useState('')
  const [type, setType] = useState('')
  const [workplaceType, setWorkplaceType] = useState('')
 
  useEffect(() => {
    let cancelled = false
 
    fetch('/api/jobs')
      .then(async (response) => {
        const data = await response.json().catch(() => ({}))
        if (!response.ok) {
          throw new Error(data.message || 'Could not load jobs')
        }
        return data
      })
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

  const categories = [...new Set(jobs.map((job) => job.category?.trim()).filter(Boolean))]
    .sort((first, second) => first.localeCompare(second))
  const searchTerm = search.trim().toLocaleLowerCase()
  const locationTerm = location.trim().toLocaleLowerCase()
  const filteredJobs = jobs.filter((job) => {
    const searchableText = [
      job.title,
      job.company,
      job.category,
      job.description,
      ...(Array.isArray(job.skills) ? job.skills : []),
    ]
      .filter(Boolean)
      .join(' ')
      .toLocaleLowerCase()
    const jobLocation = [job.city, job.state, job.country, job.location]
      .filter(Boolean)
      .join(' ')
      .toLocaleLowerCase()

    return (
      (!searchTerm || searchableText.includes(searchTerm)) &&
      (!locationTerm || jobLocation.includes(locationTerm)) &&
      (!category || job.category === category) &&
      (!type || job.type === type) &&
      (!workplaceType || job.workplaceType === workplaceType)
    )
  })
  const hasFilters = Boolean(
    search.trim() || location.trim() || category || type || workplaceType,
  )

  function clearFilters() {
    setSearch('')
    setLocation('')
    setCategory('')
    setType('')
    setWorkplaceType('')
  }

  return (
<section className="jobs-page">
<div className="page-heading">
<div>
<p className="eyebrow">Job seeker</p>
<h1>Find jobs</h1>
</div>
</div>
 
      {loading ? <p className="status">Loading jobs…</p> : null}
      {error ? <p className="form-error">{error}</p> : null}
 
      {!loading && !error && jobs.length === 0 ? (
<div className="empty-state">
<h2>No jobs available</h2>
<p>Published jobs will appear here.</p>
</div>
      ) : null}

      {!loading && !error && jobs.length > 0 ? (
        <>
          <div className="job-filters" aria-label="Search and filter jobs">
            <label>
              Search jobs
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Title, company, category, or skill"
              />
            </label>
            <label>
              Location
              <input
                type="search"
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                placeholder="City, state, or country"
              />
            </label>
            <label>
              Category
              <select value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="">All categories</option>
                {categories.map((jobCategory) => (
                  <option key={jobCategory} value={jobCategory}>
                    {jobCategory}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Job type
              <select value={type} onChange={(event) => setType(event.target.value)}>
                <option value="">All job types</option>
                {Object.entries(typeLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Workplace
              <select
                value={workplaceType}
                onChange={(event) => setWorkplaceType(event.target.value)}
              >
                <option value="">All workplaces</option>
                {Object.entries(workplaceLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="job-results-summary" aria-live="polite">
            <p>
              {filteredJobs.length} {filteredJobs.length === 1 ? 'job' : 'jobs'} found
            </p>
            {hasFilters ? (
              <button className="clear-filters" type="button" onClick={clearFilters}>
                Clear filters
              </button>
            ) : null}
          </div>

          {filteredJobs.length === 0 ? (
            <div className="empty-state">
              <h2>No matching jobs</h2>
              <p>Try changing or clearing your search filters.</p>
            </div>
          ) : null}
        </>
      ) : null}

      <div className="job-list">
        {filteredJobs.map((job) => {
          const salary = formatSalary(job)
 
          return (
<article className="job-card" key={job.id}>
<div className="job-card-main">
<div className="job-title-row">
<h2>
<Link to={`/jobs/${job.id}`}>{job.title}</Link>
</h2>
</div>
<p className="job-company">{job.company}</p>
<p>
                  {locationText(job)} · {typeLabels[job.type] || job.type} ·{' '}
                  {workplaceLabels[job.workplaceType] || job.workplaceType}
</p>
                {salary ? <p className="job-salary">{salary}</p> : null}
                {job.skills?.length ? <p>Skills: {job.skills.join(', ')}</p> : null}
<p>Posted {formatDate(job.createdAt)}</p>
</div>
<div className="job-actions">
<Link className="button" to={`/jobs/${job.id}`}>
                  View job
</Link>
</div>
</article>
          )
        })}
</div>
</section>
  )
}