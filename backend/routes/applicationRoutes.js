const express = require("express");

const {
    applyForJob,
    getMyApplications,
    getJobApplications,
    updateApplicationStatus
} = require("../controllers/applicationController");

const {
    uploadApplicationResume,
    downloadApplicationResume
} = require("../controllers/resumeController");

const {
    protect
} = require("../middleware/authMiddleware");

const {
    authorizeRoles
} = require("../middleware/roleMiddleware");

const {
    uploadResume
} = require("../middleware/uploadMiddleware");

const router = express.Router();

// Apply for a job
router.post(
    "/",
    protect,
    authorizeRoles("jobseeker"),
    applyForJob
);

// My applications
router.get(
    "/my",
    protect,
    authorizeRoles("jobseeker"),
    getMyApplications
);

// View job applicants
router.get(
    "/job/:jobId",
    protect,
    authorizeRoles("recruiter"),
    getJobApplications
);

// Update application status
router.patch(
    "/:id/status",
    protect,
    authorizeRoles("recruiter"),
    updateApplicationStatus
);

// Upload resume
router.post(
    "/:id/resume",
    protect,
    authorizeRoles("jobseeker"),
    uploadResume,
    uploadApplicationResume
);

// Download resume
router.get(
    "/:id/resume",
    protect,
    authorizeRoles("jobseeker", "recruiter"),
    downloadApplicationResume
);

module.exports = router;