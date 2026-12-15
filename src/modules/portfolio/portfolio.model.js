import mongoose from "mongoose";

const portfolioSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true
    },

    headline: {
      type: String,
      trim: true,
      maxlength: 150,
      default: ""
    },

    bio: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: ""
    },

    skills: [
      {
        name: {
          type: String,
          trim: true,
          maxlength: 60
        },
        level: {
          type: String,
          enum: ["beginner", "intermediate", "advanced"],
          default: "beginner"
        }
      }
    ],

    projects: [
      {
        title: {
          type: String,
          trim: true,
          maxlength: 120,
          required: true
        },
        description: {
          type: String,
          trim: true,
          maxlength: 1500,
          default: ""
        },
        technologies: {
          type: [String],
          default: []
        },
        projectUrl: {
          type: String,
          trim: true,
          default: ""
        },
        githubUrl: {
          type: String,
          trim: true,
          default: ""
        }
      }
    ],

    certificates: [
      {
        title: {
          type: String,
          trim: true,
          maxlength: 150,
          required: true
        },
        issuer: {
          type: String,
          trim: true,
          maxlength: 120,
          default: ""
        },
        certificateUrl: {
          type: String,
          trim: true,
          default: ""
        },
        issuedAt: {
          type: Date,
          default: null
        }
      }
    ],

    achievements: [
      {
        title: {
          type: String,
          trim: true,
          maxlength: 150,
          required: true
        },
        description: {
          type: String,
          trim: true,
          maxlength: 1000,
          default: ""
        },
        date: {
          type: Date,
          default: null
        }
      }
    ],

    socialLinks: {
      github: { type: String, trim: true, default: "" },
      linkedin: { type: String, trim: true, default: "" },
      website: { type: String, trim: true, default: "" }
    },

    isPublic: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

const Portfolio = mongoose.model("Portfolio", portfolioSchema);

export default Portfolio;