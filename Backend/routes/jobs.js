import express from "express";
import Job from "../models/job.js";
import { requireAuth, requireEmployer } from "../middleware/auth.js";
 
const router = express.Router();
 
const editableFields = [
  "title",
  "company",
  "category",
  "location",
  "description",
  "type",
  "workplaceType",
  "country",
  "state",
  "city",
  "minExperience",
  "maxExperience",
  "salary",
  "currency",
  "salaryType",
  "minSalary",
  "maxSalary",
  "skills",
  "qualifications",
  "vacancies",
  "applicationDeadline",
  "status",
];
 
function publicJob(job) {
  return {
    id: job._id,
    title: job.title,
    company: job.company,
    category: job.category,
    location: job.location,
    description: job.description,
    type: job.type,
    workplaceType: job.workplaceType,
    country: job.country,
    state: job.state,
    city: job.city,
    minExperience: job.minExperience,
    maxExperience: job.maxExperience,
    salary: job.salary,
    currency: job.currency,
    salaryType: job.salaryType,
    minSalary: job.minSalary,
    maxSalary: job.maxSalary,
    skills: job.skills,
    qualifications: job.qualifications,
    vacancies: job.vacancies,
    applicationDeadline: job.applicationDeadline,
    status: job.status,
    postedBy: job.postedBy,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
  };
}
 
function pickFields(body) {
  const fields = {};
 
  for (const field of editableFields) {
    if (body[field] !== undefined) {
      fields[field] = body[field];
    }
  }
 
  // Empty form values should be stored as "not provided".
  for (const field of ["minSalary", "maxSalary", "applicationDeadline"]) {
    if (fields[field] === "") {
      fields[field] = null;
    }
  }
 
  for (const field of ["minExperience", "maxExperience"]) {
    if (fields[field] === "") {
      fields[field] = 0;
    }
  }
 
  if (fields.vacancies === "") {
    fields.vacancies = 1;
  }
 
  return fields;
}
 
function sendError(res, err) {
  if (err.name === "ValidationError" || err.name === "CastError") {
    return res.status(400).json({ message: err.message });
  }
  res.status(500).json({ message: err.message });
}
 
// POST /api/jobs — create a job
router.post("/", requireAuth, requireEmployer, async (req, res) => {
  try {
    const { title, company, description } = req.body;
 
    if (!title || !company || !description) {
      return res.status(400).json({
        message: "Title, company, and description are required",
      });
    }
 
    if (req.body.skills !== undefined && !Array.isArray(req.body.skills)) {
      return res.status(400).json({ message: "skills must be an array" });
    }
 
    const job = await Job.create({
      ...pickFields(req.body),
      postedBy: req.user.id,
    });
 
    res.status(201).json({ job: publicJob(job) });
  } catch (err) {
    sendError(res, err);
  }
});
 
// GET /api/jobs/mine — employer's own jobs
router.get("/mine", requireAuth, requireEmployer, async (req, res) => {
  try {
    const filter = { postedBy: req.user.id };
 
    if (req.query.status) {
      filter.status = req.query.status;
    }
 
    const jobs = await Job.find(filter).sort({ createdAt: -1 });
    res.json({ jobs: jobs.map(publicJob) });
  } catch (err) {
    sendError(res, err);
  }
});
function hidePoster(job) {
  const { postedBy, ...visibleJob } = publicJob(job);
  return visibleJob;
}
 
// GET /api/jobs — public list of published jobs
router.get("/", async (req, res) => {
  try {
    const jobs = await Job.find({ status: "open" }).sort({ createdAt: -1 });
    res.json({ jobs: jobs.map(hidePoster) });
  } catch (err) {
    sendError(res, err);
  }
});
 
// GET /api/jobs/details/:id — public details of a published job
router.get("/details/:id", async (req, res) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
      return res.status(404).json({ message: "Job not found" });
    }
 
    const job = await Job.findOne({
      _id: req.params.id,
      status: "open",
    });
 
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }
 
    res.json({ job: hidePoster(job) });
  } catch (err) {
    sendError(res, err);
  }
});
// GET /api/jobs/:id — one job (owner only for now)
router.get("/:id", requireAuth, requireEmployer, async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }
    if (job.postedBy.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not your job" });
    }
    res.json({ job: publicJob(job) });
  } catch (err) {
    sendError(res, err);
  }
});
 
// PUT /api/jobs/:id — update (owner only)
router.put("/:id", requireAuth, requireEmployer, async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }
    if (job.postedBy.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not your job" });
    }
 
    if (req.body.skills !== undefined && !Array.isArray(req.body.skills)) {
      return res.status(400).json({ message: "skills must be an array" });
    }
 
    job.set(pickFields(req.body));
    await job.save();
 
    res.json({ job: publicJob(job) });
  } catch (err) {
    sendError(res, err);
  }
});
 
// DELETE /api/jobs/:id — delete the employer's own job
router.delete("/:id", requireAuth, requireEmployer, async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }
    if (job.postedBy.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not your job" });
    }
 
    await job.deleteOne();
    res.json({ message: "Job deleted" });
  } catch (err) {
    sendError(res, err);
  }
});
 
export default router;
 