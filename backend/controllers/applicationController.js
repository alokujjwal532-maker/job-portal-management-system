
const mongoose = require("mongoose");
const Application = require("../models/Application");
const Job = require("../models/Job");

// Common error handler
const handleError = (res, error) => {

    if (error.code === 11000) {
        return res.status(409).json({
            success: false,
            message: "You have already applied for this job"
        });
    }

    if (
        error.name === "ValidationError" ||
        error.name === "CastError"
    ) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }

    console.error(error);

    return res.status(500).json({
        success: false,
        message: "Internal server error"
    });
};

// 1. Apply for a job
const applyForJob = async (req, res) => {
    try {

        const { jobId, coverLetter } = req.body || {};

        if (
            !jobId ||
            !mongoose.isValidObjectId(jobId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid job ID"
            });
        }

        const job = await Job.findById(jobId);

        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Job not found"
            });
        }

        if (job.status !== "open") {
            return res.status(400).json({
                success: false,
                message: "This job is closed"
            });
        }

        const existingApplication =
            await Application.findOne({
                job: jobId,
                applicant: req.user._id
            });

        if (existingApplication) {
            return res.status(409).json({
                success: false,
                message: "You have already applied for this job"
            });
        }

        const application = await Application.create({
            job: jobId,
            applicant: req.user._id,
            coverLetter
        });

        return res.status(201).json({
            success: true,
            message: "Job application submitted successfully",
            application
        });

    } catch (error) {
        return handleError(res, error);
    }
};

// 2. Get my applications
const getMyApplications = async (req, res) => {
    try {

        const applications = await Application.find({
            applicant: req.user._id
        })
            .populate(
                "job",
                "title company location salary jobType status"
            )
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            totalApplications: applications.length,
            applications
        });

    } catch (error) {
        return handleError(res, error);
    }
};

// 3. Get applicants for a job
const getJobApplications = async (req, res) => {
    try {

        const { jobId } = req.params;

        if (!mongoose.isValidObjectId(jobId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid job ID"
            });
        }

        const job = await Job.findById(jobId);

        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Job not found"
            });
        }

        // Verify recruiter ownership
        if (
            job.postedBy.toString() !==
            req.user._id.toString()
        ) {
            return res.status(403).json({
                success: false,
                message: "You cannot view these applications"
            });
        }

        const applications = await Application.find({
            job: jobId
        })
            .populate("applicant", "name email role")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            totalApplications: applications.length,
            applications
        });

    } catch (error) {
        return handleError(res, error);
    }
};

// 4. Update application status
const updateApplicationStatus = async (req, res) => {
    try {

        const { id } = req.params;
        const { status } = req.body || {};

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid application ID"
            });
        }

        const allowedStatuses = [
            "shortlisted",
            "accepted",
            "rejected"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid application status"
            });
        }

        const application =
            await Application.findById(id);

        if (!application) {
            return res.status(404).json({
                success: false,
                message: "Application not found"
            });
        }

        const job = await Job.findById(application.job);

        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Associated job not found"
            });
        }

        // Verify recruiter ownership
        if (
            job.postedBy.toString() !==
            req.user._id.toString()
        ) {
            return res.status(403).json({
                success: false,
                message: "You cannot update this application"
            });
        }

        const transitions = {
            pending: ["shortlisted", "rejected"],
            shortlisted: ["accepted", "rejected"],
            accepted: [],
            rejected: []
        };

        if (
            !transitions[application.status].includes(status)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid status transition"
            });
        }

        const updatedApplication =
            await Application.findOneAndUpdate(
                {
                    _id: id,
                    status: application.status
                },
                { $set: { status } },
                {
                    new: true,
                    runValidators: true
                }
            );

        if (!updatedApplication) {
            return res.status(409).json({
                success: false,
                message: "Application status has changed. Try again."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Application status updated successfully",
            application: updatedApplication
        });

    } catch (error) {
        return handleError(res, error);
    }
};

module.exports = {
    applyForJob,
    getMyApplications,
    getJobApplications,
    updateApplicationStatus
};
