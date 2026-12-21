import express from "express";
import CompanyProfile from "../models/CompanyProfile.js";
import { requireAuth, requireEmployer } from "../middleware/auth.js";
 
const router = express.Router();
 
const editableFields = [
  "companyName",
  "logoUrl",
  "description",
  "industry",
  "companySize",
  "website",
  "address",
  "contactEmail",
  "contactPhone",
];
 
function emptyProfile(employerId) {
  return {
    employer: employerId,
    companyName: "",
    logoUrl: "",
    description: "",
    industry: "",
    companySize: "",
    website: "",
    address: "",
    contactEmail: "",
    contactPhone: "",
    verificationStatus: "unverified",
  };
}
 
function publicProfile(profile) {
  return {
    id: profile._id,
    employer: profile.employer,
    companyName: profile.companyName,
    logoUrl: profile.logoUrl,
    description: profile.description,
    industry: profile.industry,
    companySize: profile.companySize,
    website: profile.website,
    address: profile.address,
    contactEmail: profile.contactEmail,
    contactPhone: profile.contactPhone,
    verificationStatus: profile.verificationStatus,
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
  };
}
 
// GET /api/company — the signed-in employer's company profile
router.get("/", requireAuth, requireEmployer, async (req, res) => {
  try {
    const profile = await CompanyProfile.findOne({ employer: req.user.id });
 
    if (!profile) {
      return res.json({ profile: emptyProfile(req.user.id) });
    }
 
    res.json({ profile: publicProfile(profile) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});
 
// PUT /api/company — create or update the signed-in employer's company profile
router.put("/", requireAuth, requireEmployer, async (req, res) => {
  try {
    const updates = {};
 
    for (const field of editableFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }
 
    const profile = await CompanyProfile.findOneAndUpdate(
      { employer: req.user.id },
      { $set: updates, $setOnInsert: { employer: req.user.id } },
      { new: true, upsert: true, runValidators: true }
    );
 
    res.json({ profile: publicProfile(profile) });
  } catch (err) {
    if (err.name === "ValidationError" || err.name === "CastError") {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: err.message });
  }
});
 
export default router;