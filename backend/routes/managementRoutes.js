const express = require("express");
const mongoose = require("mongoose");

const Job = require("../models/Job");
const User = require("../models/User");

const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

const router = express.Router();

// Get recruiter-owned jobs or all admin jobs
router.get(
    "/jobs",
    protect,
    authorizeRoles("recruiter", "admin"),
    async (req, res) => {

        try {

            const filter = req.user.role === "admin"
                ? {}
                : { postedBy: req.user._id };

            const jobs = await Job.find(filter)
                .populate("postedBy", "name email")
                .sort({ createdAt: -1 });

            return res.status(200).json({
                success: true,
                totalJobs: jobs.length,
                jobs
            });

        } catch (error) {

            console.error(error);

            return res.status(500).json({
                success: false,
                message: "Unable to retrieve jobs"
            });
        }
    }
);

// Get all users - Admin only
router.get(
    "/users",
    protect,
    authorizeRoles("admin"),
    async (req, res) => {

        try {

            const users = await User.find()
                .select("name email role createdAt")
                .sort({ createdAt: -1 });

            return res.status(200).json({
                success: true,
                totalUsers: users.length,
                users
            });

        } catch (error) {

            console.error(error);

            return res.status(500).json({
                success: false,
                message: "Unable to retrieve users"
            });
        }
    }
);

// Close or reopen jobs
router.patch(
    "/jobs/:id/status",
    protect,
    authorizeRoles("recruiter", "admin"),
    async (req, res) => {

        try {

            const { id } = req.params;
            const { status } = req.body || {};

            if (!mongoose.isValidObjectId(id)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid job ID"
                });
            }

            if (!["open", "closed"].includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid job status"
                });
            }

            const job = await Job.findById(id);

            if (!job) {
                return res.status(404).json({
                    success: false,
                    message: "Job not found"
                });
            }

            if (
                req.user.role !== "admin" &&
                job.postedBy.toString() !== req.user._id.toString()
            ) {
                return res.status(403).json({
                    success: false,
                    message: "You cannot manage this job"
                });
            }

            job.status = status;
            await job.save();

            return res.status(200).json({
                success: true,
                message: "Job status updated successfully",
                job
            });

        } catch (error) {

            console.error(error);

            return res.status(500).json({
                success: false,
                message: "Unable to update job status"
            });
        }
    }
);

module.exports = router;