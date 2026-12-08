const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();

app.use(cors());
app.use(express.json());

// JSON file location
const filePath = path.join(__dirname, "tasks.json");

// Read tasks
function getTasks() {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

// Save tasks
function saveTasks(tasks) {
    fs.writeFileSync(filePath, JSON.stringify(tasks, null, 2));
}

// GET API - Fetch all tasks
app.get("/api/tasks", (req, res) => {
    const tasks = getTasks();
    res.json(tasks);
});

// PUT API - Update card column and position
app.put("/api/tasks/reorder", (req, res) => {
    const updatedTasks = req.body.tasks;

    if (!Array.isArray(updatedTasks)) {
        return res.status(400).json({
            message: "Invalid task data"
        });
    }

    const currentTasks = getTasks();

    // Check that every existing task appears exactly once
    const oldIds = currentTasks.map(task => task.id).sort();
    const newIds = updatedTasks.map(task => task.id).sort();

    if (
        JSON.stringify(oldIds) !== JSON.stringify(newIds) ||
        new Set(newIds).size !== newIds.length
    ) {
        return res.status(400).json({
            message: "Invalid task IDs"
        });
    }

    const validColumns = ["todo", "progress", "done"];

    const valid = updatedTasks.every(task =>
        validColumns.includes(task.column) &&
        Number.isInteger(task.position) &&
        task.position >= 0
    );

    if (!valid) {
        return res.status(400).json({
            message: "Invalid column or position"
        });
    }

    // Save updated tasks in JSON file
    saveTasks(updatedTasks);

    res.json({
        message: "Tasks reordered successfully!",
        tasks: updatedTasks
    });
});

// Start server
app.listen(5000, () => {
    console.log("Server running on http://localhost:5000");
});