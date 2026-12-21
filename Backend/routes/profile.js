import express from "express";

import JobSeekerProfile from "../models/jobseekerprofile.js";

import { requireAuth, requireJobSeeker } from "../middleware/auth.js";
 
const router = express.Router();
 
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
 