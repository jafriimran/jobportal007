import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
 
const emptyProfile = {
  phone: '',
  location: '',
  professionalSummary: '',
  skills: '',
  preferredLocations: '',
  expectedSalary: '',
  employmentPreferences: [],
}
 
const employmentTypes = [
  ['full-time', 'Full-time'],
  ['part-time', 'Part-time'],
  ['contract', 'Contract'],
  ['internship', 'Internship'],
]
 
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
 
function toList(value) {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}
 
export default function JobSeekerProfile() {
  const [profile, setProfile] = useState(emptyProfile)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
 
  useEffect(() => {
    request('/api/profile')
      .then((data) => {
        const saved = data.profile
        setProfile({
          phone: saved.phone || '',
          location: saved.location || '',
          professionalSummary: saved.professionalSummary || '',
          skills: (saved.skills || []).join(', '),
          preferredLocations: (saved.preferredLocations || []).join(', '),
          expectedSalary: saved.expectedSalary || '',
          employmentPreferences: saved.employmentPreferences || [],
        })
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])
 
  function updateField(event) {
    const { name, value } = event.target
    setProfile((current) => ({ ...current, [name]: value }))
  }
 
  function togglePreference(value) {
    setProfile((current) => {
      const selected = current.employmentPreferences.includes(value)
      return {
        ...current,
        employmentPreferences: selected
          ? current.employmentPreferences.filter((item) => item !== value)
          : [...current.employmentPreferences, value],
      }
    })
  }
 
  async function saveProfile(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setSubmitting(true)
 
    try {
      await request('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          ...profile,
          skills: toList(profile.skills),
          preferredLocations: toList(profile.preferredLocations),
        }),
      })
      setMessage('Profile saved')
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }
 
  if (loading) {
    return <p className="status">Loading profile…</p>
  }
 
  return (
<section className="jobs-page form-page">
<div className="page-heading">
<div>
<p className="eyebrow">Job seeker</p>
<h1>My profile</h1>
</div>
</div>
 
      <form className="job-form" onSubmit={saveProfile}>
        {error ? <p className="form-error">{error}</p> : null}
        {message ? <p className="status">{message}</p> : null}
 
        <div className="form-row">
<label>
            Phone
<input
              type="text"
              name="phone"
              value={profile.phone}
              onChange={updateField}
              placeholder="416-555-0100"
            />
</label>
 
          <label>
            Location
<input
              type="text"
              name="location"
              value={profile.location}
              onChange={updateField}
              placeholder="Toronto, Ontario"
            />
</label>
</div>
 
        <label>
          Professional summary
<textarea
            name="professionalSummary"
            value={profile.professionalSummary}
            onChange={updateField}
            rows="5"
            placeholder="Describe your experience and what you are looking for."
          />
</label>
 
        <label>
          Skills
<input
            type="text"
            name="skills"
            value={profile.skills}
            onChange={updateField}
            placeholder="React, JavaScript, CSS"
          />
</label>
 
        <label>
          Preferred job locations
<input
            type="text"
            name="preferredLocations"
            value={profile.preferredLocations}
            onChange={updateField}
            placeholder="Toronto, Remote"
          />
</label>
 
        <label>
          Expected salary
<input
            type="text"
            name="expectedSalary"
            value={profile.expectedSalary}
            onChange={updateField}
            placeholder="$70k - $85k"
          />
</label>
 
        <fieldset>
<legend>Employment preferences</legend>
          {employmentTypes.map(([value, label]) => (
<label className="choice" key={value}>
<input
                type="checkbox"
                checked={profile.employmentPreferences.includes(value)}
                onChange={() => togglePreference(value)}
              />
              {label}
</label>
          ))}
</fieldset>
 
        <div className="form-actions">
<button className="button" type="submit" disabled={submitting}>
            {submitting ? 'Saving…' : 'Save profile'}
</button>
<Link className="button-secondary" to="/">
            Cancel
</Link>
</div>
</form>
</section>
  )
}