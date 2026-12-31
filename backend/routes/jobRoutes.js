const express = require("express");

const {
    createJob,
    getAllJobs,
    getSingleJob,
    updateJob,
    deleteJob
} = require("../controllers/jobController");

const {
    protect
} = require("../middleware/authMiddleware");

const {
    authorizeRoles
} = require("../middleware/roleMiddleware");

const router = express.Router();

// Create job
router.post(
    "/",
    protect,
    authorizeRoles("recruiter"),
    createJob
);

// Get all jobs
router.get("/", getAllJobs);

// Get single job
router.get("/:id", getSingleJob);

// Update job
router.put(
    "/:id",
    protect,
    authorizeRoles("recruiter"),
    updateJob
);

// Delete job
router.delete(
    "/:id",
    protect,
    authorizeRoles("recruiter", "admin"),
    deleteJob
);

module.exports = router;