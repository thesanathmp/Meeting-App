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

// Helper function to send email via HTTP API (Brevo / Resend) if configured, falling back to SMTP
async function sendMailHelper(options: {
  to: string;
  subject: string;
  html: string;
  fromName: string;
  fromEmail: string;
}) {
  // 1. Try Brevo API if BREVO_API_KEY is configured
  if (process.env.BREVO_API_KEY) {
    try {
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'accept': 'application/json',
          'api-key': process.env.BREVO_API_KEY,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: options.fromName, email: options.fromEmail },
          to: [{ email: options.to }],
          subject: options.subject,
          htmlContent: options.html,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Brevo API responded with status ${response.status}: ${errText}`);
      }

      const result = await response.json();
      console.log('Email sent successfully via Brevo HTTP API:', result);
      return true;
    } catch (error) {
      console.error('Failed to send email via Brevo HTTP API:', error);
      throw error;
    }
  }

  // 2. Try Resend API if RESEND_API_KEY is configured
  if (process.env.RESEND_API_KEY) {
    try {
      // For Resend testing with unverified domains, we must use onboarding@resend.dev
      const fromEmail = options.fromEmail.includes('gmail.com') || !options.fromEmail.includes('@')
        ? 'onboarding@resend.dev'
        : options.fromEmail;

      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: `${options.fromName} <${fromEmail}>`,
          to: [options.to],
          subject: options.subject,
          html: options.html,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Resend API responded with status ${response.status}: ${errText}`);
      }

      const result = await response.json();
      console.log('Email sent successfully via Resend HTTP API:', result);
      return true;
    } catch (error) {
      console.error('Failed to send email via Resend HTTP API:', error);
      throw error;
    }
  }

  // 3. Fallback to standard Nodemailer SMTP transport
  const mailOptions = {
    from: `"${options.fromName}" <${options.fromEmail}>`,
    to: options.to,
    subject: options.subject,
    html: options.html,
  };

  const info = await transporter.sendMail(mailOptions);
  console.log('Email sent successfully via SMTP: %s', info.messageId);
  
  if (process.env.SMTP_HOST?.includes('ethereal')) {
    console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info as any));
  }
  return true;
}

export async function sendPasswordResetEmail(email: string, resetLink: string) {
  const fromEmail = process.env.SMTP_USER || 'support@meetingapp.com';
  const html = `
    <h2>Password Reset Request</h2>
    <p>You requested to reset your password. Click the link below to set a new password:</p>
    <a href="${resetLink}" style="display:inline-block;padding:10px 20px;background-color:#4f46e5;color:#ffffff;text-decoration:none;border-radius:5px;">Reset Password</a>
    <p>If you didn't request this, you can safely ignore this email.</p>
    <p>This link will expire in 1 hour.</p>
  `;

  try {
    await sendMailHelper({
      to: email,
      subject: 'Password Reset Request',
      html,
      fromName: 'Meeting App',
      fromEmail,
    });
    return true;
  } catch (error) {
    console.error('Error sending password reset email:', error);
    return false;
  }
}

export async function sendGuestMeetingInvite(email: string, inviterName: string, meetingTitle: string, joinLink: string) {
  const fromEmail = process.env.SMTP_USER || 'invites@meetingapp.com';
  const html = `
    <h2>You're invited!</h2>
    <p><b>${inviterName}</b> has invited you to join the meeting: <b>${meetingTitle}</b>.</p>
    <p>Click the secure link below to join the meeting as a guest. No account is required.</p>
    <a href="${joinLink}" style="display:inline-block;padding:12px 24px;margin-top:10px;background-color:#4f46e5;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;">Join Meeting</a>
    <p style="margin-top: 20px; font-size: 12px; color: #666;">If you didn't expect this invitation, you can safely ignore this email.</p>
  `;

  try {
    await sendMailHelper({
      to: email,
      subject: `You have been invited to a meeting: ${meetingTitle}`,
      html,
      fromName: 'Meeting App Invites',
      fromEmail,
    });
    return { success: true };
  } catch (error: any) {
    console.error('Error sending guest invite email:', error);
    return { success: false, error: error.message || error.toString() };
  }
}

