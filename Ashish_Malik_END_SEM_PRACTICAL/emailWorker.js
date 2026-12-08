const { Worker } = require("bullmq");
const nodemailer = require("nodemailer");

const worker = new Worker("emailQueue", async (job) => {

    const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASSWORD
        }
    });

    await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: job.data.email,
        subject: job.data.subject,
        text: job.data.message
    });

    console.log("Email sent successfully!");

}, {
    connection: {
        host: "127.0.0.1",
        port: 6379
    }
});
