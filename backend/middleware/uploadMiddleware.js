const multer = require("multer");
const path = require("path");

// Temporarily store the file in memory
const storage = multer.memoryStorage();

// Validate file type
const fileFilter = (req, file, cb) => {

    const extension = path.extname(
        file.originalname
    ).toLowerCase();

    if (
        file.mimetype === "application/pdf" &&
        extension === ".pdf"
    ) {
        cb(null, true);
    } else {
        cb(new Error("Only PDF files are allowed"));
    }
};

// Configure Multer
const upload = multer({
    storage,

    fileFilter,

    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
        fields: 0
    }
}).single("resume");

// Handle upload errors
const uploadResume = (req, res, next) => {

    upload(req, res, (error) => {

        if (error) {

            if (error.code === "LIMIT_FILE_SIZE") {
                return res.status(413).json({
                    success: false,
                    message: "Resume must not exceed 5 MB"
                });
            }

            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        next();
    });
};

module.exports = { uploadResume };