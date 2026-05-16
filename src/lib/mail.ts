import nodemailer from 'nodemailer';

// Initialize Nodemailer transporter with Gmail SMTP
// You need to create an "App Password" in your Google Account:
// 1. Go to your Google Account > Security
// 2. Enable 2-Step Verification
// 3. Search for "App Passwords"
// 4. Create one for "Mail" and "Other (Custom Name)" e.g. AM Ford
// 5. Use that 16-character password here

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

export const DEFAULT_FROM_EMAIL = process.env.GMAIL_USER || 'noreply@amford.com';

export default transporter;
