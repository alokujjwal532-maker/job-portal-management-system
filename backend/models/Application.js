const mongoose = require("mongoose");

const applicationSchema = new mongoose.Schema(
    {
        job: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Job",
            required: true
        },

        applicant: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        coverLetter: {
            type: String,
            trim: true,
            default: "",
            maxlength: 5000
        },

        resume: {
            type: String,
            default: ""
        },

        resumeData: {
            type: Buffer,
            select: false
        },

        resumeSize: {
            type: Number,
            default: 0
        },

        resumeUploadedAt: {
            type: Date,
            default: null
        },

        status: {
            type: String,
            enum: [
                "pending",
                "shortlisted",
                "accepted",
                "rejected"
            ],
            default: "pending"
        }
    },
    {
        timestamps: true
    }
);

// Prevent duplicate applications
applicationSchema.index(
    { job: 1, applicant: 1 },
    { unique: true }
);

module.exports = mongoose.model(
    "Application",
    applicationSchema
);