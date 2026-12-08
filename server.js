
const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");

const app = express();

// Create uploads folder
const uploadDir = "uploads";
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

// Configure disk storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

// Configure upload limits
const upload = multer({
    storage: storage,
    limits: {
        fileSize: 2 * 1024 * 1024
    }
});

// Image upload route
app.post("/upload", upload.single("image"), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).send("No image uploaded");
        }

        // Validate actual file type using magic bytes
        const { fileTypeFromFile } =
            await import("file-type");

        const type = await fileTypeFromFile(req.file.path);

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!type || !allowedTypes.includes(type.mime)) {
            fs.unlinkSync(req.file.path);
            return res.status(400).send("Invalid image file");
        }

        res.send("Image uploaded successfully!");
    } catch (error) {
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }

        res.status(500).send("Upload failed");
    }
});

// Start server
app.listen(3000, () => {
    console.log("Server running on port 3000");
});
