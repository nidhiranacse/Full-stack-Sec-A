
const { Worker } = require("bullmq");
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: "your-email@gmail.com",
        pass: "your-app-password"
    }
});

const worker = new Worker("emailQueue", async (job) => {
    await transporter.sendMail({
        from: "your-email@gmail.com",
        to: job.data.email,
        subject: job.data.subject,
        text: job.data.message
    });

    console.log("Email sent successfully");
}, {
    connection: {
        host: "localhost",
        port: 6379
    }
});

worker.on("failed", (job, error) => {
    console.log("Job failed:", error.message);
});
