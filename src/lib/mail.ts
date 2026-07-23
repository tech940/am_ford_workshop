import nodemailer from 'nodemailer';

// SMTP transport configured from the EMAIL_* env vars:
//   EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASS, EMAIL_FROM
// Works with any SMTP provider. For Gmail, use host=smtp.gmail.com, port=465,
// and an "App Password" (Google Account > Security > 2-Step Verification > App Passwords)
// as EMAIL_PASS.
const port = Number(process.env.EMAIL_PORT) || 587;

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port,
  secure: port === 465, // implicit TLS on 465; STARTTLS on 587/others
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Must be a BARE address — email-actions wraps it as `"AM FORD OPERATIONS" <...>`.
// EMAIL_FROM may include a display name ("AM Kia <addr>"), which would nest badly,
// so prefer EMAIL_USER (the bare SMTP address).
export const DEFAULT_FROM_EMAIL =
  process.env.EMAIL_USER || process.env.EMAIL_FROM || 'noreply@amford.com';

export default transporter;
