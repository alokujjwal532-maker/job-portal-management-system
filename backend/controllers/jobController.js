
const mongoose = require("mongoose");
const Job = require("../models/Job");

// Allowed fields from request body
const jobFields = [
    "title",
    "description",
    "company",
    "location",
    "salary",
    "jobType",
    "experience",
    "skills",
    "vacancies",
    "status"
];

const getJobData = (body = {}) => {
    const data = {};

    for (const field of jobFields) {
        if (body[field] !== undefined) {
            data[field] = body[field];
        }
    }

    return data;
};

// Common error handler
const handleError = (res, error) => {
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

// 1. Create Job
const createJob = async (req, res) => {
    try {
        const job = await Job.create({
            ...getJobData(req.body),
            postedBy: req.user._id
        });

        return res.status(201).json({
            success: true,
            message: "Job created successfully",
            job
        });

    } catch (error) {
        return handleError(res, error);
    }
};

// 2. Get All Jobs

const getAllJobs = async (req, res) => {

    try {

        const {
            search = "",
            location = "",
            jobType = "",
            minSalary = "",
            maxSalary = "",
            sort = "latest",
            page = "1",
            limit = "6"
        } = req.query;

        // Validate query parameters

        const values = [
            search,
            location,
            jobType,
            minSalary,
            maxSalary,
            sort,
            page,
            limit
        ];

        if (!values.every(value => typeof value === "string")) {
            return res.status(400).json({
                success: false,
                message: "Invalid search parameters"
            });
        }

        const pageNumber = Number(page);
        const pageLimit = Number(limit);

        if (
            !Number.isInteger(pageNumber) ||
            pageNumber < 1 ||
            pageNumber > 10000 ||
            !Number.isInteger(pageLimit) ||
            pageLimit < 1 ||
            pageLimit > 50
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid pagination parameters"
            });
        }

        if (search.length > 100 || location.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Search text is too long"
            });
        }

        // Only show open jobs
        const filter = {
            status: "open"
        };

        // Escape special regex characters
        const escapeRegex = (value) =>
            value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        // Search by title, company, location or skill
        if (search.trim()) {

            const keyword = new RegExp(
                escapeRegex(search.trim()),
                "i"
            );

            filter.$or = [
                { title: keyword },
                { company: keyword },
                { location: keyword },
                { skills: keyword }
            ];
        }

        // Location filter
        if (location.trim()) {

            filter.location = new RegExp(
                escapeRegex(location.trim()),
                "i"
            );
        }

        // Job type filter
        if (jobType) {

            const allowedTypes = [
                "Full-time",
                "Part-time",
                "Internship",
                "Contract"
            ];

            if (!allowedTypes.includes(jobType)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid job type"
                });
            }

            filter.jobType = jobType;
        }

        // Salary filters
        if (minSalary !== "" || maxSalary !== "") {

            const minimum = minSalary !== ""
                ? Number(minSalary)
                : 0;

            const maximum = maxSalary !== ""
                ? Number(maxSalary)
                : null;

            if (
                !Number.isFinite(minimum) ||
                minimum < 0 ||
                (
                    maximum !== null &&
                    (
                        !Number.isFinite(maximum) ||
                        maximum < minimum
                    )
                )
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid salary range"
                });
            }

            filter.salary = {
                $gte: minimum
            };

            if (maximum !== null) {
                filter.salary.$lte = maximum;
            }
        }

        // Sorting
        const sortOptions = {
            latest: {
                createdAt: -1,
                _id: -1
            },
            salaryHigh: {
                salary: -1,
                _id: -1
            },
            salaryLow: {
                salary: 1,
                _id: 1
            }
        };

        if (!Object.hasOwn(sortOptions, sort)) {
            return res.status(400).json({
                success: false,
                message: "Invalid sort option"
            });
        }

        // Pagination
        const skip = (pageNumber - 1) * pageLimit;

        const [jobs, totalJobs] = await Promise.all([

            Job.find(filter)
                .populate("postedBy", "name")
                .sort(sortOptions[sort])
                .skip(skip)
                .limit(pageLimit),

            Job.countDocuments(filter)

        ]);

        return res.status(200).json({
            success: true,
            totalJobs,
            currentPage: pageNumber,
            totalPages: Math.ceil(totalJobs / pageLimit),
            jobs
        });

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve jobs"
        });
    }
};


// 3. Get Single Job
const getSingleJob = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid job ID"
            });
        }

        const job = await Job.findOne({
            _id: id,
            status: "open"
        }).populate("postedBy", "name");

        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Job not found"
            });
        }

        return res.status(200).json({
            success: true,
            job
        });

    } catch (error) {
        return handleError(res, error);
    }
};

// 4. Update Job
const updateJob = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid job ID"
            });
        }

        const job = await Job.findById(id);

        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Job not found"
            });
        }

        // Check job ownership
        if (
            job.postedBy.toString() !==
            req.user._id.toString()
        ) {
            return res.status(403).json({
                success: false,
                message: "You cannot update this job"
            });
        }

        const updatedJob = await Job.findByIdAndUpdate(
            id,
            { $set: getJobData(req.body) },
            {
                new: true,
                runValidators: true
            }
        );

        return res.status(200).json({
            success: true,
            message: "Job updated successfully",
            job: updatedJob
        });

    } catch (error) {
        return handleError(res, error);
    }
};

// 5. Delete Job
const deleteJob = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid job ID"
            });
        }

        const job = await Job.findById(id);

        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Job not found"
            });
        }

        // Allow job owner or admin
        if (
            job.postedBy.toString() !==
            req.user._id.toString() &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                success: false,
                message: "You cannot delete this job"
            });
        }

const Application = require("../models/Application");

const hasApplications = await Application.exists({
    job: id
});

if (hasApplications) {
    return res.status(409).json({
        success: false,
        message: "This job has applications. Close the job instead."
    });
}

await Job.findByIdAndDelete(id);

        return res.status(200).json({
            success: true,
            message: "Job deleted successfully"
        });

    } catch (error) {
        return handleError(res, error);
    }
};

module.exports = {
    createJob,
    getAllJobs,
    getSingleJob,
    updateJob,
    deleteJob
};
