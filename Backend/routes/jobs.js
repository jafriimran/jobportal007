import express from "express";
import Job from "../models/job.js";
import { requireAuth, requireEmployer } from "../middleware/auth.js";
 
const router = express.Router();
 
function publicJob(job) {
  return {
    id: job._id,
    title: job.title,
    company: job.company,
    location: job.location,
    description: job.description,
    type: job.type,
    salary: job.salary,
    status: job.status,
    postedBy: job.postedBy,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
  };
}
 
// POST /api/jobs — create a job
router.post("/", requireAuth, requireEmployer, async (req, res) => {
  try {
    const { title, company, location, description, type, salary, status } = req.body;
 
    if (!title || !company || !description) {
      return res.status(400).json({
        message: "Title, company, and description are required",
      });
    }
 
    const job = await Job.create({
      title,
      company,
      location,
      description,
      type,
      salary,
      status,
      postedBy: req.user.id,
    });
 
    res.status(201).json({ job: publicJob(job) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});
 
// GET /api/jobs/mine — employer's own jobs
router.get("/mine", requireAuth, requireEmployer, async (req, res) => {
  try {
    const jobs = await Job.find({ postedBy: req.user.id }).sort({ createdAt: -1 });
    res.json({ jobs: jobs.map(publicJob) });
  } catch (err) {
    res.status(500).json({ message: err.message });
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
    res.status(500).json({ message: err.message });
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
 
    const { title, company, location, description, type, salary, status } = req.body;
 
    if (title !== undefined) job.title = title;
    if (company !== undefined) job.company = company;
    if (location !== undefined) job.location = location;
    if (description !== undefined) job.description = description;
    if (type !== undefined) job.type = type;
    if (salary !== undefined) job.salary = salary;
    if (status !== undefined) job.status = status;
 
    await job.save();
    res.json({ job: publicJob(job) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});
 
// DELETE /api/jobs/:id — optional for v1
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
    res.status(500).json({ message: err.message });
  }
});
 
export default router;