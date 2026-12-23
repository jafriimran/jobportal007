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
  const [hasLoaded, setHasLoaded] = useState(false)
  const [error, setError] = useState('')
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')
  const [location, setLocation] = useState('')
  const [category, setCategory] = useState('')
  const [type, setType] = useState('')
  const [workplaceType, setWorkplaceType] = useState('')
 
  useEffect(() => {
    let cancelled = false
    const params = new URLSearchParams()
    const filters = { search, location, category, type, workplaceType }
    Object.entries(filters).forEach(([name, value]) => {
      if (value.trim()) params.set(name, value.trim())
    })
    const query = params.size ? `?${params.toString()}` : ''

    const timeout = setTimeout(() => {
      fetch(`/api/jobs${query}`)
        .then(async (response) => {
          const data = await response.json().catch(() => ({}))
          if (!response.ok) {
            throw new Error(data.message || 'Could not load jobs')
          }
          return data
        })
        .then((data) => {
          if (!cancelled) {
            setJobs(data.jobs)
            setCategories(data.categories || [])
          }
        })
        .catch((err) => {
          if (!cancelled) setError(err.message)
        })
        .finally(() => {
          if (!cancelled) {
            setLoading(false)
            setHasLoaded(true)
          }
        })
    }, 250)

    return () => {
      cancelled = true
      clearTimeout(timeout)
    }
  }, [search, location, category, type, workplaceType])

  const hasFilters = Boolean(
    search.trim() || location.trim() || category || type || workplaceType,
  )

  function updateFilter(setter, value) {
    setError('')
    setLoading(true)
    setter(value)
  }

  function clearFilters() {
    setError('')
    setLoading(true)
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
 
      {hasLoaded ? (
        <>
          <div className="job-filters" aria-label="Search and filter jobs">
            <label>
              Search jobs
              <input
                type="search"
                value={search}
                onChange={(event) => updateFilter(setSearch, event.target.value)}
                placeholder="Title, company, category, or skill"
              />
            </label>
            <label>
              Location
              <input
                type="search"
                value={location}
                onChange={(event) => updateFilter(setLocation, event.target.value)}
                placeholder="City, state, or country"
              />
            </label>
            <label>
              Category
              <select
                value={category}
                onChange={(event) => updateFilter(setCategory, event.target.value)}
              >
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
              <select
                value={type}
                onChange={(event) => updateFilter(setType, event.target.value)}
              >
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
                onChange={(event) => updateFilter(setWorkplaceType, event.target.value)}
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
        </>
      ) : null}

      {hasLoaded && !loading && !error ? (
        <>
          <div className="job-results-summary" aria-live="polite">
            <p>
              {jobs.length} {jobs.length === 1 ? 'job' : 'jobs'} found
            </p>
            {hasFilters ? (
              <button className="clear-filters" type="button" onClick={clearFilters}>
                Clear filters
              </button>
            ) : null}
          </div>

          {jobs.length === 0 ? (
            <div className="empty-state">
              <h2>{hasFilters ? 'No matching jobs' : 'No jobs available'}</h2>
              <p>
                {hasFilters
                  ? 'Try changing or clearing your search filters.'
                  : 'Published jobs will appear here.'}
              </p>
            </div>
          ) : null}
        </>
      ) : null}

      <div className="job-list">
        {!loading &&
          !error &&
          jobs.map((job) => {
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