
const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");
const { fileTypeFromFile } = require("file-type");

const app = express();
const PORT = 3000;

// Create uploads folder automatically
const uploadDir = path.join(__dirname, "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

// Configure Multer
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },

    filename: (req, file, cb) => {
        cb(null, randomUUID());
    }
});

// Maximum file size: 5 MB
const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1
    }
});

// Serve frontend
app.use(express.static(__dirname));

// Image upload API
app.post("/upload", upload.single("image"), async (req, res) => {

    if (!req.file) {
        return res.status(400).send("Please select an image");
    }

    try {
        // Check actual file type using magic bytes
        const type = await fileTypeFromFile(req.file.path);

        const allowedTypes = ["image/jpeg", "image/png"];

        // Reject invalid files
        if (!type || !allowedTypes.includes(type.mime)) {

            fs.unlinkSync(req.file.path);

            return res.status(400).send("Invalid image file!");
        }

        res.status(200).send("Image uploaded successfully!");

    } catch (error) {

        if (fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }

        res.status(500).send("Upload failed");
    }
});

// Handle upload errors
app.use((err, req, res, next) => {

    if (err instanceof multer.MulterError) {

        if (err.code === "LIMIT_FILE_SIZE") {
            return res.status(400).send("File size exceeds 5 MB!");
        }

        return res.status(400).send(err.message);
    }

    res.status(500).send("Something went wrong");
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
