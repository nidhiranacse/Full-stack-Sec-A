const express = require("express");
const emailQueue = require("./queue");

const app = express();
app.use(express.json());

app.post("/send-email", async (req, res) => {
    try {
        const { email, subject, message } = req.body;

        await emailQueue.add("sendEmail", {
            email,
            subject,
            message
        }, {
            attempts: 5,
            backoff: {
                type: "exponential",
                delay: 1000
            }
        });

        res.send("Email job added to queue");
    } catch (error) {
        res.status(500).send("Error adding email job");
    }
});

app.listen(3000, () => {
    console.log("Server running on port 3000");
});