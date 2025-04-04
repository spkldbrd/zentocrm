import nodemailer from 'nodemailer';

// In a real production app, you would use a proper email service
// For development, we'll use a testing service
let transporter: nodemailer.Transporter;

// Initialize the email transporter
export function initializeEmailTransporter() {
  // Check if we're in development mode
  if (process.env.NODE_ENV !== 'production') {
    // For development, log emails instead of sending them
    transporter = nodemailer.createTransport({
      jsonTransport: true
    });
    return;
  }

  // For production, use environment variables to configure the SMTP service
  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || '587');
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    console.warn('Email configuration incomplete. Emails will be logged but not sent.');
    transporter = nodemailer.createTransport({
      jsonTransport: true
    });
    return;
  }

  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass
    }
  });
}

// Send password reset email
export async function sendPasswordResetEmail(email: string, resetLink: string) {
  const mailOptions = {
    from: process.env.EMAIL_FROM || 'noreply@crmapp.com',
    to: email,
    subject: 'Reset Your Password',
    text: `You requested a password reset. Please follow this link to reset your password: ${resetLink}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #4F46E5;">Password Reset Request</h2>
        <p>You requested a password reset for your CRM account.</p>
        <p>Please click the link below to reset your password:</p>
        <p>
          <a href="${resetLink}" style="display: inline-block; background-color: #4F46E5; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px;">Reset Password</a>
        </p>
        <p>If you didn't request this, you can safely ignore this email.</p>
        <p>This link will expire in 1 hour.</p>
      </div>
    `
  };

  const info = await transporter.sendMail(mailOptions);

  if (process.env.NODE_ENV !== 'production') {
    console.log('Email sent (development mode):', info);
  }

  return info;
}

// Send user invitation email
export async function sendInvitationEmail(email: string, name: string, inviteLink: string, inviterName: string) {
  const mailOptions = {
    from: process.env.EMAIL_FROM || 'noreply@crmapp.com',
    to: email,
    subject: 'You\'ve been invited to join the CRM',
    text: `${inviterName} has invited you to join the CRM. Please follow this link to set up your account: ${inviteLink}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #4F46E5;">CRM Invitation</h2>
        <p>Hello ${name},</p>
        <p>${inviterName} has invited you to join the CRM system.</p>
        <p>Please click the link below to set up your account:</p>
        <p>
          <a href="${inviteLink}" style="display: inline-block; background-color: #4F46E5; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px;">Accept Invitation</a>
        </p>
        <p>This link will expire in 7 days.</p>
      </div>
    `
  };

  const info = await transporter.sendMail(mailOptions);

  if (process.env.NODE_ENV !== 'production') {
    console.log('Email sent (development mode):', info);
  }

  return info;
}
