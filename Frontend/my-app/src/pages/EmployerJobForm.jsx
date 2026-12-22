import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
 
const emptyJob = {
  title: '',
  company: '',
  category: '',
  location: '',
  description: '',
  type: 'full-time',
  workplaceType: 'on-site',
  country: '',
  state: '',
  city: '',
  minExperience: 0,
  maxExperience: 0,
  salary: '',
  currency: 'CAD',
  salaryType: 'annual',
  minSalary: '',
  maxSalary: '',
  skills: '',
  qualifications: '',
  vacancies: 1,
  applicationDeadline: '',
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
 
function toFormJob(saved) {
  const formJob = { ...emptyJob }
 
  for (const field of Object.keys(emptyJob)) {
    if (saved[field] !== undefined && saved[field] !== null) {
      formJob[field] = saved[field]
    }
  }
 
  formJob.skills = (saved.skills || []).join(', ')
  formJob.applicationDeadline = saved.applicationDeadline
    ? saved.applicationDeadline.slice(0, 10)
    : ''
 
  return formJob
}
 
function toList(value) {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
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
      .then((data) => setJob(toFormJob(data.job)))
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
 
    const minSalary = job.minSalary === '' ? null : Number(job.minSalary)
    const maxSalary = job.maxSalary === '' ? null : Number(job.maxSalary)
    const minExperience = Number(job.minExperience || 0)
    const maxExperience = Number(job.maxExperience || 0)
 
    if (minSalary !== null && maxSalary !== null && minSalary > maxSalary) {
      setError('Minimum salary cannot exceed maximum salary')
      return
    }
 
    if (minExperience > maxExperience) {
      setError('Minimum experience cannot exceed maximum experience')
      return
    }
 
    const submitter = event.nativeEvent.submitter
    const status = submitter?.value === 'draft' ? 'draft' : job.status
 
    setSubmitting(true)
 
    try {
      await request(isEditing ? `/api/jobs/${id}` : '/api/jobs', {
        method: isEditing ? 'PUT' : 'POST',
        body: JSON.stringify({
          ...job,
          skills: toList(job.skills),
          status,
        }),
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
 
        <div className="form-row">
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
 
          <label>
            Job category
<input
              type="text"
              name="category"
              value={job.category}
              onChange={updateField}
              placeholder="Software Development"
            />
</label>
</div>
 
        <div className="form-row">
<label>
            Employment type
<select name="type" value={job.type} onChange={updateField}>
<option value="full-time">Full-time</option>
<option value="part-time">Part-time</option>
<option value="contract">Contract</option>
<option value="internship">Internship</option>
</select>
</label>
 
          <label>
            Workplace type
<select
              name="workplaceType"
              value={job.workplaceType}
              onChange={updateField}
>
<option value="on-site">On-site</option>
<option value="hybrid">Hybrid</option>
<option value="remote">Remote</option>
</select>
</label>
</div>
 
        <div className="form-row">
<label>
            Country
<select name="country" value={job.country} onChange={updateField}>
<option value="">Select country</option>
<option value="Canada">Canada</option>
<option value="USA">USA</option>
</select>
</label>
 
          <label>
            Province / State
<input
              type="text"
              name="state"
              value={job.state}
              onChange={updateField}
              placeholder="Ontario"
            />
</label>
</div>
 
        <div className="form-row">
<label>
            City
<input
              type="text"
              name="city"
              value={job.city}
              onChange={updateField}
              placeholder="Toronto"
            />
</label>
 
          <label>
            Location
<input
              type="text"
              name="location"
              value={job.location}
              onChange={updateField}
              placeholder="Toronto, Ontario"
            />
</label>
</div>
 
        <div className="form-row">
<label>
            Minimum experience (years)
<input
              type="number"
              name="minExperience"
              value={job.minExperience}
              onChange={updateField}
              min="0"
              step="1"
            />
</label>
 
          <label>
            Maximum experience (years)
<input
              type="number"
              name="maxExperience"
              value={job.maxExperience}
              onChange={updateField}
              min="0"
              step="1"
            />
</label>
</div>
 
        <div className="form-row">
<label>
            Currency
<select name="currency" value={job.currency} onChange={updateField}>
<option value="CAD">CAD</option>
<option value="USD">USD</option>
</select>
</label>
 
          <label>
            Salary type
<select
              name="salaryType"
              value={job.salaryType}
              onChange={updateField}
>
<option value="annual">Annual</option>
<option value="hourly">Hourly</option>
</select>
</label>
</div>
 
        <div className="form-row">
<label>
            Minimum salary
<input
              type="number"
              name="minSalary"
              value={job.minSalary}
              onChange={updateField}
              min="0"
              placeholder="70000"
            />
</label>
 
          <label>
            Maximum salary
<input
              type="number"
              name="maxSalary"
              value={job.maxSalary}
              onChange={updateField}
              min="0"
              placeholder="90000"
            />
</label>
</div>
 
        <label>
          Salary note
<input
            type="text"
            name="salary"
            value={job.salary}
            onChange={updateField}
            placeholder="Optional, for example: plus bonus"
          />
</label>
 
        <label>
          Required skills
<input
            type="text"
            name="skills"
            value={job.skills}
            onChange={updateField}
            placeholder="React, JavaScript, CSS"
          />
<small>Separate skills with commas.</small>
</label>
 
        <div className="form-row">
<label>
            Number of vacancies
<input
              type="number"
              name="vacancies"
              value={job.vacancies}
              onChange={updateField}
              min="1"
              step="1"
            />
</label>
 
          <label>
            Application deadline
<input
              type="date"
              name="applicationDeadline"
              value={job.applicationDeadline}
              onChange={updateField}
            />
</label>
</div>
 
        <label>
          Description
<textarea
            name="description"
            value={job.description}
            onChange={updateField}
            rows="7"
            placeholder="Describe the role and its responsibilities."
            required
          />
</label>
 
        <label>
          Qualifications
<textarea
            name="qualifications"
            value={job.qualifications}
            onChange={updateField}
            rows="4"
            placeholder="List the education, certifications, or experience required."
          />
</label>
 
        <label>
          Status
<select name="status" value={job.status} onChange={updateField}>
<option value="draft">Draft</option>
<option value="open">Published</option>
<option value="unpublished">Unpublished</option>
<option value="closed">Closed</option>
</select>
</label>
 
        <div className="form-actions">
<button
            className="button-secondary"
            type="submit"
            value="draft"
            disabled={submitting}
>
            Save as draft
</button>
<button className="button" type="submit" disabled={submitting}>
            {submitting ? 'Saving…' : isEditing ? 'Save changes' : 'Save job'}
</button>
<Link className="button-secondary" to="/employer/jobs">
            Cancel
</Link>
</div>
</form>
</section>
  )
}