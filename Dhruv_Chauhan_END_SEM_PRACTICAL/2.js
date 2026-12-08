const { Worker } = require("bullmq");
const nodemailer = require("nodemailer");
const Redis = require("ioredis");

const connection = new Redis({
    host: "127.0.0.1",
    port: 6379,
    maxRetriesPerRequest: null
});

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: "your-email@gmail.com",
        pass: "your-app-password"
    }
});

const worker = new Worker("emailQueue", async (job) => {
    const { email, subject, message } = job.data;

    await transporter.sendMail({
        from: "your-email@gmail.com",
        to: email,
        subject: subject,
        text: message
    });

    console.log("Email sent successfully!");
}, {
    connection,
    concurrency: 5
});