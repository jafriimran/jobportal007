import express from "express";
import mongoose from "mongoose";
import Application from "../models/Application.js";
import Job from "../models/job.js";
import User from "../models/Users.js";
import JobSeekerProfile from "../models/JobSeekerProfile.js";
import {
  requireAuth,
  requireJobSeeker,
  requireEmployer,
} from "../middleware/auth.js";
 
const router = express.Router();
 
function isValidId(id) {
  return /^[a-f\d]{24}$/i.test(id);
}
 
function publicApplication(application) {
  return {
    id: application._id,
    job: application.job,
    applicant: application.applicant,
    coverLetter: application.coverLetter,
    status: application.status,
    createdAt: application.createdAt,
    updatedAt: application.updatedAt,
  };
}
 
function deadlinePassed(job) {
  if (!job.applicationDeadline) return false;
 
  // The deadline date itself is still open for applications.
  const endOfDeadline = new Date(job.applicationDeadline);
  endOfDeadline.setUTCHours(23, 59, 59, 999);
  return Date.now() > endOfDeadline.getTime();
}
 
async function findOpenJob(jobId, res) {
  if (!isValidId(jobId)) {
    res.status(404).json({ message: "Job not found" });
    return null;
  }
 
  const job = await Job.findOne({ _id: jobId, status: "open" });
  if (!job) {
    res.status(404).json({ message: "Job not found" });
    return null;
  }
 
  return job;
}
 
function sendError(res, err) {
  if (err.code === 11000) {
    return res.status(409).json({ message: "You have already applied to this job" });
  }
  if (
    err.name === "ValidationError" ||
    err.name === "CastError" ||
    err instanceof mongoose.Error
  ) {
    return res.status(400).json({ message: err.message });
  }
  res.status(500).json({ message: err.message });
}
 
// POST /api/applications/jobs/:jobId — job seeker applies to an open job
router.post(
  "/jobs/:jobId",
  requireAuth,
  requireJobSeeker,
  async (req, res) => {
    try {
      const job = await findOpenJob(req.params.jobId, res);
      if (!job) return;
 
      if (deadlinePassed(job)) {
        return res.status(400).json({ message: "The application deadline has passed" });
      }
 
      const coverLetter =
        typeof req.body.coverLetter === "string" ? req.body.coverLetter.trim() : "";
 
      if (coverLetter.length > 5000) {
        return res.status(400).json({
          message: "Cover letter cannot be longer than 5000 characters",
        });
      }
 
      const existing = await Application.findOne({
        job: job._id,
        applicant: req.user.id,
      });
      if (existing) {
        return res.status(409).json({ message: "You have already applied to this job" });
      }
 
      const application = await Application.create({
        job: job._id,
        applicant: req.user.id,
        coverLetter,
      });
 
      res.status(201).json({ application: publicApplication(application) });
    } catch (err) {
      sendError(res, err);
    }
  }
);
 
// GET /api/applications/jobs/:jobId/status — whether the job seeker already applied
router.get(
  "/jobs/:jobId/status",
  requireAuth,
  requireJobSeeker,
  async (req, res) => {
    try {
      if (!isValidId(req.params.jobId)) {
        return res.status(404).json({ message: "Job not found" });
      }
 
      const application = await Application.findOne({
        job: req.params.jobId,
        applicant: req.user.id,
      });
 
      res.json({
        applied: Boolean(application),
        application: application ? publicApplication(application) : null,
      });
    } catch (err) {
      sendError(res, err);
    }
  }
);
 
// GET /api/applications/mine — the job seeker's own applications
router.get("/mine", requireAuth, requireJobSeeker, async (req, res) => {
  try {
    const applications = await Application.find({ applicant: req.user.id })
      .populate(
        "job",
        "title company location city state country type workplaceType status"
      )
      .sort({ createdAt: -1 });
 
    res.json({
      applications: applications.map((application) => {
        const item = publicApplication(application);
        if (application.job) {
          item.job = {
            id: application.job._id,
            title: application.job.title,
            company: application.job.company,
            location: application.job.location,
            city: application.job.city,
            state: application.job.state,
            country: application.job.country,
            type: application.job.type,
            workplaceType: application.job.workplaceType,
            status: application.job.status,
          };
        }
        return item;
      }),
    });
  } catch (err) {
    sendError(res, err);
  }
});
 
// GET /api/applications/jobs/:jobId — applicants for a job owned by the employer
router.get(
  "/jobs/:jobId",
  requireAuth,
  requireEmployer,
  async (req, res) => {
    try {
      if (!isValidId(req.params.jobId)) {
        return res.status(404).json({ message: "Job not found" });
      }
 
      const job = await Job.findById(req.params.jobId);
      if (!job) {
        return res.status(404).json({ message: "Job not found" });
      }
      if (job.postedBy.toString() !== req.user.id) {
        return res.status(403).json({ message: "Not your job" });
      }
 
      const applications = await Application.find({ job: job._id })
        .populate({
          path: "applicant",
          model: User,
          select: "name email",
        })
        .sort({ createdAt: -1 });
 
      const applicantIds = applications
        .map((application) => application.applicant?._id)
        .filter(Boolean);
 
      const profiles = await JobSeekerProfile.find({
        user: { $in: applicantIds },
      });
      const profileByUser = new Map(
        profiles.map((profile) => [profile.user.toString(), profile])
      );
 
      res.json({
        job: {
          id: job._id,
          title: job.title,
          company: job.company,
        },
        applications: applications.map((application) => {
          const applicant = application.applicant;
          const profile = applicant
            ? profileByUser.get(applicant._id.toString())
            : null;
 
          return {
            ...publicApplication(application),
            applicant: applicant
              ? {
                  id: applicant._id,
                  name: applicant.name,
                  email: applicant.email,
                  phone: profile?.phone || "",
                  location: profile?.location || "",
                  skills: profile?.skills || [],
                  professionalSummary: profile?.professionalSummary || "",
                  resume: profile?.resume?.fileName
                    ? {
                        fileName: profile.resume.fileName,
                        size: profile.resume.size,
                      }
                    : null,
                }
              : null,
          };
        }),
      });
    } catch (err) {
      sendError(res, err);
    }
  }
);

// PATCH /api/applications/:applicationId/status — update an application for an owned job
router.patch(
  "/:applicationId/status",
  requireAuth,
  requireEmployer,
  async (req, res) => {
    try {
      if (!isValidId(req.params.applicationId)) {
        return res.status(404).json({ message: "Application not found" });
      }

      const { status } = req.body || {};
      if (
        typeof status !== "string" ||
        !Application.schema.path("status").enumValues.includes(status)
      ) {
        return res.status(400).json({
          message: "Status must be applied, reviewed, shortlisted, rejected, or hired",
        });
      }

      const application = await Application.findById(req.params.applicationId);

      if (!application) {
        return res.status(404).json({ message: "Application not found" });
      }

      const job = await Job.findById(application.job).select("postedBy");
      if (!job) {
        return res.status(404).json({ message: "Application not found" });
      }
      if (job.postedBy?.toString() !== req.user.id) {
        return res.status(403).json({ message: "Not your job" });
      }

      application.status = status;
      await application.save();

      res.json({ application: publicApplication(application) });
    } catch (err) {
      sendError(res, err);
    }
  }
);

export default router;