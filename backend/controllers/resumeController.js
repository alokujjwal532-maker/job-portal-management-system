
const mongoose = require("mongoose");
const Application = require("../models/Application");
const Job = require("../models/Job");

// 1. Upload resume
const uploadApplicationResume = async (req, res) => {

    try {

        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid application ID"
            });
        }

        const application = await Application.findById(id);

        if (!application) {
            return res.status(404).json({
                success: false,
                message: "Application not found"
            });
        }

        // Verify application ownership
        if (
            application.applicant.toString() !==
            req.user._id.toString()
        ) {
            return res.status(403).json({
                success: false,
                message: "You cannot upload a resume for this application"
            });
        }

        // Check if file exists
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please upload your resume"
            });
        }

        // Check PDF file signature
        const signature = req.file.buffer
            .subarray(0, 5)
            .toString("ascii");

        if (signature !== "%PDF-") {
            return res.status(400).json({
                success: false,
                message: "Invalid PDF file"
            });
        }

        // Store resume in MongoDB
        const result = await Application.updateOne(
            {
                _id: id,
                applicant: req.user._id
            },
            {
                $set: {
                    resume: "resume.pdf",
                    resumeData: req.file.buffer,
                    resumeSize: req.file.size,
                    resumeUploadedAt: new Date()
                }
            }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({
                success: false,
                message: "Application not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Resume uploaded successfully",
            resume: {
                filename: "resume.pdf",
                size: req.file.size,
                applicationId: id
            }
        });

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Resume upload failed"
        });
    }
};

// 2. Download resume
const downloadApplicationResume = async (req, res) => {

    try {

        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid application ID"
            });
        }

        const application = await Application.findById(id);

        if (!application) {
            return res.status(404).json({
                success: false,
                message: "Application not found"
            });
        }

        let isAuthorized = false;

        // Job seeker can download their own resume
        if (req.user.role === "jobseeker") {

            isAuthorized =
                application.applicant.toString() ===
                req.user._id.toString();
        }

        // Recruiter can download resumes for their jobs
        if (req.user.role === "recruiter") {

            const job = await Job.findById(
                application.job
            );

            isAuthorized =
                job !== null &&
                job.postedBy.toString() ===
                req.user._id.toString();
        }

        if (!isAuthorized) {
            return res.status(403).json({
                success: false,
                message: "You cannot access this resume"
            });
        }

        // Retrieve private file data
        const resumeApplication =
            await Application.findById(id)
                .select("+resumeData");

        if (
            !resumeApplication ||
            !resumeApplication.resumeData ||
            !resumeApplication.resumeData.length
        ) {
            return res.status(404).json({
                success: false,
                message: "Resume not found"
            });
        }

        // Configure file download
        res.setHeader(
            "Content-Type",
            "application/pdf"
        );

        res.setHeader(
            "Content-Disposition",
            'attachment; filename="resume.pdf"'
        );

        res.setHeader(
            "Cache-Control",
            "private, no-store"
        );

        res.setHeader(
            "X-Content-Type-Options",
            "nosniff"
        );

        return res.status(200).send(
            resumeApplication.resumeData
        );

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Resume download failed"
        });
    }
};

module.exports = {
    uploadApplicationResume,
    downloadApplicationResume
};
