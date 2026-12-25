/**
 * Email Service
 * -------------
 * Sends real emails via Resend (https://resend.com — free tier, no domain
 * verification needed since it sends from their shared "onboarding@resend.dev"
 * address by default).
 *
 * If RESEND_API_KEY isn't set, emails are just logged to the console instead
 * of failing — so the app works end-to-end without an email account, and you
 * can see exactly what *would* have been sent.
 */

const isConfigured = () => !!process.env.RESEND_API_KEY;

let resendClient = null;
function getClient() {
  if (!resendClient) {
    const { Resend } = require("resend");
    resendClient = new Resend(process.env.RESEND_API_KEY);
  }
  return resendClient;
}

const FROM_ADDRESS = process.env.EMAIL_FROM || "EduMind AI <onboarding@resend.dev>";

/**
 * @param {string} to - recipient email
 * @param {string} subject
 * @param {string} html - email body as HTML
 */
async function sendEmail(to, subject, html) {
  if (!isConfigured()) {
    console.log(`[EMAIL STUB] Would send to ${to}: "${subject}"`);
    console.log(`  Set RESEND_API_KEY in backend/.env to send this for real.`);
    return { stubbed: true };
  }

  const client = getClient();
  const { data, error } = await client.emails.send({
    from: FROM_ADDRESS,
    to,
    subject,
    html,
  });

  if (error) {
    console.error("Resend email error:", error);
    throw new Error(`Failed to send email: ${error.message || JSON.stringify(error)}`);
  }
  return data;
}

// --- Templated senders for each notification type -------------------------

async function sendAssignmentEmail(to, studentName, assignmentTitle, courseTitle, dueDate) {
  const dueDateStr = new Date(dueDate).toLocaleDateString(undefined, { dateStyle: "long" });
  return sendEmail(
    to,
    `New assignment: ${assignmentTitle}`,
    `<div style="font-family: sans-serif; max-width: 480px;">
      <h2 style="color:#101c36;">New Assignment Posted</h2>
      <p>Hi ${studentName},</p>
      <p>A new assignment has been posted in <strong>${courseTitle}</strong>:</p>
      <p style="background:#f4f6fa; padding:12px 16px; border-radius:8px;">
        <strong>${assignmentTitle}</strong><br/>
        Due: ${dueDateStr}
      </p>
      <p>Log in to EduMind AI to view the full details and submit your work.</p>
    </div>`
  );
}

async function sendAnnouncementEmail(to, studentName, announcementTitle, announcementMessage, courseTitle) {
  return sendEmail(
    to,
    `${courseTitle}: ${announcementTitle}`,
    `<div style="font-family: sans-serif; max-width: 480px;">
      <h2 style="color:#101c36;">Course Announcement</h2>
      <p>Hi ${studentName},</p>
      <p>Your instructor posted an announcement in <strong>${courseTitle}</strong>:</p>
      <p style="background:#f4f6fa; padding:12px 16px; border-radius:8px;">
        <strong>${announcementTitle}</strong><br/>
        ${announcementMessage}
      </p>
    </div>`
  );
}

async function sendCertificateEmail(to, studentName, certificateTitle) {
  return sendEmail(
    to,
    `You earned a certificate! 🎓`,
    `<div style="font-family: sans-serif; max-width: 480px;">
      <h2 style="color:#101c36;">Congratulations, ${studentName}!</h2>
      <p>You've earned a new certificate:</p>
      <p style="background:#fdf1de; padding:12px 16px; border-radius:8px; color:#101c36;">
        <strong>${certificateTitle}</strong>
      </p>
      <p>Log in to EduMind AI to download it.</p>
    </div>`
  );
}

module.exports = {
  sendEmail,
  sendAssignmentEmail,
  sendAnnouncementEmail,
  sendCertificateEmail,
  isConfigured,
};
