import mongoose from "mongoose";
 
const jobSeekerProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
 
    // Personal and contact information
    phone: {
      type: String,
      trim: true,
      default: "",
    },
    location: {
      type: String,
      trim: true,
      default: "",
    },
 
    professionalSummary: {
      type: String,
      trim: true,
      default: "",
    },
 
    skills: {
      type: [String],
      default: [],
    },
 
    preferredLocations: {
      type: [String],
      default: [],
    },
 
    expectedSalary: {
      type: String,
      trim: true,
      default: "",
    },
 
    employmentPreferences: {
      type: [String],
      enum: ["full-time", "part-time", "contract", "internship"],
      default: [],
    },
  },
  { timestamps: true }
);
 
const JobSeekerProfile = mongoose.model(
  "JobSeekerProfile",
  jobSeekerProfileSchema
);
 
export default JobSeekerProfile;