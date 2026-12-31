const getJobSeekerDashboard = (req, res) => {
    res.status(200).json({
        success: true,
        message: "Welcome to Job Seeker Dashboard",
        user: {
            name: req.user.name,
            email: req.user.email,
            role: req.user.role
        }
    });
};

const getRecruiterDashboard = (req, res) => {
    res.status(200).json({
        success: true,
        message: "Welcome to Recruiter Dashboard",
        user: {
            name: req.user.name,
            email: req.user.email,
            role: req.user.role
        }
    });
};

const getAdminDashboard = (req, res) => {
    res.status(200).json({
        success: true,
        message: "Welcome to Admin Dashboard",
        user: {
            name: req.user.name,
            email: req.user.email,
            role: req.user.role
        }
    });
};

module.exports = {
    getJobSeekerDashboard,
    getRecruiterDashboard,
    getAdminDashboard
};