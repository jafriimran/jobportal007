import mongoose from "mongoose";
 
const jobSchema = new mongoose.Schema(

  {

    title: {

      type: String,

      required: true,

      trim: true,

    },

    company: {

      type: String,

      required: true,

      trim: true,

    },

    category: {

      type: String,

      trim: true,

      default: "",

    },

    location: {

      type: String,

      trim: true,

      default: "",

    },

    description: {

      type: String,

      required: true,

      trim: true,

    },

    type: {

      type: String,

      enum: ["full-time", "part-time", "contract", "internship"],

      default: "full-time",

    },

    workplaceType: {

      type: String,

      enum: ["remote", "hybrid", "on-site"],

      default: "on-site",

    },

    country: {

      type: String,

      enum: ["", "Canada", "USA"],

      default: "",

    },

    state: {

      type: String,

      trim: true,

      default: "",

    },

    city: {

      type: String,

      trim: true,

      default: "",

    },

    minExperience: {

      type: Number,

      min: 0,

      default: 0,

    },

    maxExperience: {

      type: Number,

      min: 0,

      default: 0,

    },

    salary: {

      type: String,

      trim: true,

      default: "",

    },

    currency: {

      type: String,

      enum: ["CAD", "USD"],

      default: "CAD",

    },

    salaryType: {

      type: String,

      enum: ["annual", "hourly"],

      default: "annual",

    },

    minSalary: {

      type: Number,

      min: 0,

      default: null,

    },

    maxSalary: {

      type: Number,

      min: 0,

      default: null,

    },

    skills: {

      type: [String],

      default: [],

    },

    qualifications: {

      type: String,

      trim: true,

      default: "",

    },

    vacancies: {

      type: Number,

      min: 1,

      default: 1,

    },

    applicationDeadline: {

      type: Date,

      default: null,

    },

    postedBy: {

      type: mongoose.Schema.Types.ObjectId,

      ref: "User",

      required: true,

    },

    status: {

      type: String,

      enum: ["draft", "open", "unpublished", "closed"],

      default: "open",

    },

  },

  { timestamps: true }

);
 
jobSchema.pre("validate", function () {

  if (

    this.minSalary != null &&

    this.maxSalary != null &&

    this.minSalary > this.maxSalary

  ) {

    this.invalidate("minSalary", "Minimum salary cannot exceed maximum salary");

  }
 
  if (this.minExperience > this.maxExperience) {

    this.invalidate(

      "minExperience",

      "Minimum experience cannot exceed maximum experience"

    );

  }

});
 
const Job = mongoose.model("Job", jobSchema);
 
export default Job;
 