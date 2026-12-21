import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
 
const emptyCompany = {
  companyName: '',
  logoUrl: '',
  description: '',
  industry: '',
  companySize: '',
  website: '',
  address: '',
  contactEmail: '',
  contactPhone: '',
  verificationStatus: 'unverified',
}
 
const companySizes = ['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+']
 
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
 
export default function CompanyProfile() {
  const [company, setCompany] = useState(emptyCompany)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
 
  useEffect(() => {
    request('/api/company')
      .then((data) => {
        setCompany({ ...emptyCompany, ...data.profile })
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])
 
  function updateField(event) {
    const { name, value } = event.target
    setCompany((current) => ({ ...current, [name]: value }))
  }
 
  async function saveCompany(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setSubmitting(true)
 
    try {
      const data = await request('/api/company', {
        method: 'PUT',
        body: JSON.stringify({
          companyName: company.companyName,
          logoUrl: company.logoUrl,
          description: company.description,
          industry: company.industry,
          companySize: company.companySize,
          website: company.website,
          address: company.address,
          contactEmail: company.contactEmail,
          contactPhone: company.contactPhone,
        }),
      })
      setCompany({ ...emptyCompany, ...data.profile })
      setMessage('Company profile saved')
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }
 
  if (loading) {
    return <p className="status">Loading company profile…</p>
  }
 
  return (
<section className="jobs-page form-page">
<div className="page-heading">
<div>
<p className="eyebrow">Employer</p>
<h1>Company profile</h1>
<p>
            Verification status:{' '}
<span className="status-badge">{company.verificationStatus}</span>
</p>
</div>
</div>
 
      <form className="job-form" onSubmit={saveCompany}>
        {error ? <p className="form-error">{error}</p> : null}
        {message ? <p className="status">{message}</p> : null}
 
        <label>
          Company name
<input
            type="text"
            name="companyName"
            value={company.companyName}
            onChange={updateField}
            placeholder="Proleed"
            required
          />
</label>
 
        <label>
          Logo URL
<input
            type="url"
            name="logoUrl"
            value={company.logoUrl}
            onChange={updateField}
            placeholder="https://example.com/logo.png"
          />
</label>
 
        <div className="form-row">
<label>
            Industry
<input
              type="text"
              name="industry"
              value={company.industry}
              onChange={updateField}
              placeholder="Information Technology"
            />
</label>
 
          <label>
            Company size
<select
              name="companySize"
              value={company.companySize}
              onChange={updateField}
>
<option value="">Select size</option>
              {companySizes.map((size) => (
<option key={size} value={size}>
                  {size} employees
</option>
              ))}
</select>
</label>
</div>
 
        <label>
          Website
<input
            type="url"
            name="website"
            value={company.website}
            onChange={updateField}
            placeholder="https://example.com"
          />
</label>
 
        <label>
          Address
<input
            type="text"
            name="address"
            value={company.address}
            onChange={updateField}
            placeholder="Toronto, Ontario"
          />
</label>
 
        <div className="form-row">
<label>
            Contact email
<input
              type="email"
              name="contactEmail"
              value={company.contactEmail}
              onChange={updateField}
              placeholder="jobs@example.com"
            />
</label>
 
          <label>
            Contact phone
<input
              type="text"
              name="contactPhone"
              value={company.contactPhone}
              onChange={updateField}
              placeholder="416-555-0100"
            />
</label>
</div>
 
        <label>
          Company description
<textarea
            name="description"
            value={company.description}
            onChange={updateField}
            rows="6"
            placeholder="Describe the company, what it does, and its culture."
          />
</label>
 
        <div className="form-actions">
<button className="button" type="submit" disabled={submitting}>
            {submitting ? 'Saving…' : 'Save company profile'}
</button>
<Link className="button-secondary" to="/employer/jobs">
            Cancel
</Link>
</div>
</form>
</section>
  )
}