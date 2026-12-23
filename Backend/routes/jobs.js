import express from "express";
import Job from "../models/job.js";
import { requireAuth, requireEmployer } from "../middleware/auth.js";
 
const router = express.Router();

class InvalidJobQueryError extends Error {}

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

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getQueryString(query, name, maxLength = 100) {
  const value = query[name];
  if (value === undefined) return "";
  if (typeof value !== "string" || value.length > maxLength) {
    throw new InvalidJobQueryError(
      `${name} must be a string of at most ${maxLength} characters`,
    );
  }
  return value.trim();
}

function getPublicJobsFilter(query) {
  const filter = { status: "open" };
  const search = getQueryString(query, "search");
  const location = getQueryString(query, "location");
  const category = getQueryString(query, "category");
  const type = getQueryString(query, "type");
  const workplaceType = getQueryString(query, "workplaceType");

  if (search) {
    const searchRegex = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { title: searchRegex },
      { company: searchRegex },
      { category: searchRegex },
      { description: searchRegex },
      { skills: searchRegex },
    ];
  }

  if (location) {
    const locationRegex = new RegExp(escapeRegex(location), "i");
    filter.$and = [
      ...(filter.$and || []),
      {
        $or: [
          { city: locationRegex },
          { state: locationRegex },
          { country: locationRegex },
          { location: locationRegex },
        ],
      },
    ];
  }

  if (category) filter.category = category;
  if (type) {
    if (!["full-time", "part-time", "contract", "internship"].includes(type)) {
      throw new InvalidJobQueryError("type is not a supported job type");
    }
    filter.type = type;
  }
  if (workplaceType) {
    if (!["remote", "hybrid", "on-site"].includes(workplaceType)) {
      throw new InvalidJobQueryError("workplaceType is not supported");
    }
    filter.workplaceType = workplaceType;
  }

  return filter;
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
    const filter = getPublicJobsFilter(req.query);
    const [jobs, categories] = await Promise.all([
      Job.find(filter).sort({ createdAt: -1 }),
      Job.distinct("category", { status: "open", category: { $nin: ["", null] } }),
    ]);
    res.json({
      jobs: jobs.map(hidePoster),
      categories: categories.sort((first, second) => first.localeCompare(second)),
    });
  } catch (err) {
    if (err instanceof InvalidJobQueryError) {
      return res.status(400).json({ message: err.message });
    }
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
 