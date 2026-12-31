const express = require("express");

const { protect } = require("../middleware/authMiddleware");

const { authorizeRoles } = require("../middleware/roleMiddleware");

const {
    getJobSeekerDashboard,
    getRecruiterDashboard,
    getAdminDashboard
} = require("../controllers/dashboardController");

const router = express.Router();

router.get(
    "/jobseeker",
    protect,
    authorizeRoles("jobseeker"),
    getJobSeekerDashboard
);

router.get(
    "/recruiter",
    protect,
    authorizeRoles("recruiter"),
    getRecruiterDashboard
);

router.get(
    "/admin",
    protect,
    authorizeRoles("admin"),
    getAdminDashboard
);

module.exports = router;