import nodemailer from 'nodemailer';
import { env } from '../../core/env.js';

const isGmail = process.env.SMTP_HOST?.toLowerCase().includes('gmail');

const transporterOptions: any = isGmail
  ? {
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      family: 4, // Force IPv4 to fix Render's IPv6 routing issue
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
      connectionTimeout: 10000,
      tls: {
        rejectUnauthorized: false
      }
    }
  : {
      host: process.env.SMTP_HOST || 'smtp.ethereal.email',
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: parseInt(process.env.SMTP_PORT || '587', 10) === 465,
      family: 4, // Force IPv4
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
      connectionTimeout: 10000,
    };

const transporter = nodemailer.createTransport(transporterOptions);

export async function sendPasswordResetEmail(email: string, resetLink: string) {
  const mailOptions = {
    from: `"Meeting App" <${process.env.SMTP_USER || 'support@meetingapp.com'}>`,
    to: email,
    subject: 'Password Reset Request',
    html: `
      <h2>Password Reset Request</h2>
      <p>You requested to reset your password. Click the link below to set a new password:</p>
      <a href="${resetLink}" style="display:inline-block;padding:10px 20px;background-color:#4f46e5;color:#ffffff;text-decoration:none;border-radius:5px;">Reset Password</a>
      <p>If you didn't request this, you can safely ignore this email.</p>
      <p>This link will expire in 1 hour.</p>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('Password reset email sent: %s', info.messageId);
    // If using ethereal email for dev, log the preview URL
    if (process.env.SMTP_HOST?.includes('ethereal')) {
      console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info as any));
    }
    return true;
  } catch (error) {
    console.error('Error sending email:', error);
    return false;
  }
}

export async function sendGuestMeetingInvite(email: string, inviterName: string, meetingTitle: string, joinLink: string) {
  const mailOptions = {
    from: `"Meeting App Invites" <${process.env.SMTP_USER || 'invites@meetingapp.com'}>`,
    to: email,
    subject: `You have been invited to a meeting: ${meetingTitle}`,
    html: `
      <h2>You're invited!</h2>
      <p><b>${inviterName}</b> has invited you to join the meeting: <b>${meetingTitle}</b>.</p>
      <p>Click the secure link below to join the meeting as a guest. No account is required.</p>
      <a href="${joinLink}" style="display:inline-block;padding:12px 24px;margin-top:10px;background-color:#4f46e5;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;">Join Meeting</a>
      <p style="margin-top: 20px; font-size: 12px; color: #666;">If you didn't expect this invitation, you can safely ignore this email.</p>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('Guest invite email sent: %s', info.messageId);
    if (process.env.SMTP_HOST?.includes('ethereal')) {
      console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info as any));
    }
    return { success: true };
  } catch (error: any) {
    console.error('Error sending guest invite email:', error);
    return { success: false, error: error.message || error.toString() };
  }
}
