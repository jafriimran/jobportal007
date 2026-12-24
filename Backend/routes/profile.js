import express from "express";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import multer from "multer";

import JobSeekerProfile from "../models/JobSeekerProfile.js";
import Application from "../models/Application.js";
import Job from "../models/job.js";

import {
  requireAuth,
  requireJobSeeker,
  requireEmployer,
} from "../middleware/auth.js";
 
const router = express.Router();
const resumeDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../uploads/resumes"
);
mkdirSync(resumeDirectory, { recursive: true });

const resumeMimeTypes = new Map([
  [".pdf", "application/pdf"],
  [".doc", "application/msword"],
  [
    ".docx",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
]);

const resumeUpload = multer({
  storage: multer.diskStorage({
    destination: resumeDirectory,
    filename: (_req, file, callback) => {
      callback(null, `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (resumeMimeTypes.get(extension) !== file.mimetype) {
      return callback(new Error("Upload a PDF, DOC, or DOCX resume."));
    }
    callback(null, true);
  },
});

function handleResumeUpload(req, res, next) {
  resumeUpload.single("resume")(req, res, (error) => {
    if (!error) return next();

    const message =
      error.code === "LIMIT_FILE_SIZE"
        ? "Resume must be 5 MB or smaller."
        : error.message;
    res.status(400).json({ message });
  });
}

function publicResume(resume) {
  if (!resume?.fileName) return null;
  return {
    fileName: resume.fileName,
    size: resume.size,
    uploadedAt: resume.uploadedAt,
  };
}

function sendResume(profile, res) {
  if (!profile?.resume?.storageName) {
    return res.status(404).json({ message: "Resume not found" });
  }

  res.download(
    path.join(resumeDirectory, profile.resume.storageName),
    profile.resume.fileName,
    {
      headers: {
        "Content-Type": "application/octet-stream",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    },
    (error) => {
      if (error && !res.headersSent) {
        res.status(404).json({ message: "Resume file not found" });
      }
    }
  );
}
 
const editableFields = [

  "phone",

  "location",

  "professionalSummary",

  "skills",

  "preferredLocations",

  "expectedSalary",

  "employmentPreferences",

];
 
const listFields = ["skills", "preferredLocations", "employmentPreferences"];
 
function emptyProfile(userId) {

  return {

    user: userId,

    phone: "",

    location: "",

    professionalSummary: "",

    skills: [],

    preferredLocations: [],

    expectedSalary: "",

    employmentPreferences: [],

    resume: null,

  };

}
 
function publicProfile(profile) {

  return {

    id: profile._id,

    user: profile.user,

    phone: profile.phone,

    location: profile.location,

    professionalSummary: profile.professionalSummary,

    skills: profile.skills,

    preferredLocations: profile.preferredLocations,

    expectedSalary: profile.expectedSalary,

    employmentPreferences: profile.employmentPreferences,

    resume: publicResume(profile.resume),

    createdAt: profile.createdAt,

    updatedAt: profile.updatedAt,

  };

}
 
// GET /api/profile — the signed-in job seeker's profile

router.get("/", requireAuth, requireJobSeeker, async (req, res) => {

  try {

    const profile = await JobSeekerProfile.findOne({ user: req.user.id });
 
    if (!profile) {

      return res.json({ profile: emptyProfile(req.user.id) });

    }
 
    res.json({ profile: publicProfile(profile) });

  } catch (err) {

    res.status(500).json({ message: err.message });

  }

});

// POST /api/profile/resume — upload or replace the signed-in job seeker's resume
router.post(
  "/resume",
  requireAuth,
  requireJobSeeker,
  handleResumeUpload,
  async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ message: "Choose a resume file to upload." });
    }

    const fileName = path
      .basename(req.file.originalname.replace(/\\/g, "/"))
      .replace(/[\u0000-\u001f\u007f]/g, "")
      .slice(0, 200);

    try {
      const previousProfile = await JobSeekerProfile.findOne({
        user: req.user.id,
      }).select("+resume.storageName");
      const profile = await JobSeekerProfile.findOneAndUpdate(
        { user: req.user.id },
        {
          $set: {
            resume: {
              fileName: fileName || "resume",
              storageName: path.basename(req.file.filename),
              mimeType: req.file.mimetype,
              size: req.file.size,
              uploadedAt: new Date(),
            },
          },
          $setOnInsert: { user: req.user.id },
        },
        { new: true, upsert: true, runValidators: true }
      ).select("+resume.storageName");

      if (
        previousProfile?.resume?.storageName &&
        previousProfile.resume.storageName !== profile.resume.storageName
      ) {
        await unlink(
          path.join(resumeDirectory, previousProfile.resume.storageName)
        ).catch((error) => {
          if (error.code !== "ENOENT") {
            console.error("Could not remove the replaced resume:", error);
          }
        });
      }

      res.json({ profile: publicProfile(profile) });
    } catch (error) {
      await unlink(req.file.path).catch((cleanupError) => {
        if (cleanupError.code !== "ENOENT") {
          console.error("Could not remove a failed resume upload:", cleanupError);
        }
      });

      if (error.name === "ValidationError") {
        return res.status(400).json({ message: error.message });
      }
      res.status(500).json({ message: error.message });
    }
  }
);

// GET /api/profile/resume — download the signed-in job seeker's resume
router.get("/resume", requireAuth, requireJobSeeker, async (req, res) => {
  try {
    const profile = await JobSeekerProfile.findOne({ user: req.user.id }).select(
      "+resume.storageName"
    );
    sendResume(profile, res);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/profile/resume/:userId — employers may download resumes of applicants to their jobs
router.get(
  "/resume/:userId",
  requireAuth,
  requireEmployer,
  async (req, res) => {
    try {
      if (!/^[a-f\d]{24}$/i.test(req.params.userId)) {
        return res.status(404).json({ message: "Resume not found" });
      }

      const jobs = await Job.find({ postedBy: req.user.id }).select("_id");
      const application = await Application.findOne({
        applicant: req.params.userId,
        job: { $in: jobs.map((job) => job._id) },
      }).select("_id");

      if (!application) {
        return res
          .status(403)
          .json({ message: "You can only view resumes of your applicants." });
      }

      const profile = await JobSeekerProfile.findOne({
        user: req.params.userId,
      }).select("+resume.storageName");
      sendResume(profile, res);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }
);

// PUT /api/profile — create or update the signed-in job seeker's profile
router.put("/", requireAuth, requireJobSeeker, async (req, res) => {

  try {

    const updates = {};
 
    for (const field of editableFields) {

      if (req.body[field] !== undefined) {

        updates[field] = req.body[field];

      }

    }
 
    for (const field of listFields) {

      if (updates[field] !== undefined && !Array.isArray(updates[field])) {

        return res.status(400).json({

          message: `${field} must be an array`,

        });

      }

    }
 
    const profile = await JobSeekerProfile.findOneAndUpdate(

      { user: req.user.id },

      { $set: updates, $setOnInsert: { user: req.user.id } },

      { new: true, upsert: true, runValidators: true }

    );
 
    res.json({ profile: publicProfile(profile) });

  } catch (err) {

    if (err.name === "ValidationError") {

      return res.status(400).json({ message: err.message });

    }

    res.status(500).json({ message: err.message });

  }

});
 
export default router;
 