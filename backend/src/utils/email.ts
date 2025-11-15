import nodemailer from 'nodemailer';
import { logger } from './logger';

interface EmailOptions {
  to: string;
  subject: string;
  text?: string;
  html?: string;
}

class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: parseInt(process.env.EMAIL_PORT || '587'),
      secure: process.env.EMAIL_SECURE === 'true',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });
  }

  async sendEmail(options: EmailOptions): Promise<void> {
    try {
      const mailOptions = {
        from: process.env.EMAIL_FROM || 'FinanceTracker <noreply@financetracker.com>',
        to: options.to,
        subject: options.subject,
        text: options.text,
        html: options.html
      };

      await this.transporter.sendMail(mailOptions);
      logger.info(`Email sent successfully to ${options.to}`);
    } catch (error) {
      logger.error('Failed to send email:', error);
      throw new Error('Failed to send email');
    }
  }

  async sendPasswordReset(email: string, resetToken: string, firstName: string): Promise<void> {
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${resetToken}`;
    
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Reset Your Password</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
          <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #2563eb;">Reset Your Password</h2>
            <p>Hi ${firstName},</p>
            <p>You recently requested to reset your password for your FinanceTracker account. Click the button below to reset it:</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetUrl}" style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">Reset Password</a>
            </div>
            <p>If you did not request a password reset, please ignore this email or contact support if you have questions.</p>
            <p>This password reset link will expire in 1 hour.</p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
            <p style="font-size: 12px; color: #666;">
              If the button above doesn't work, copy and paste this URL into your browser:<br>
              ${resetUrl}
            </p>
          </div>
        </body>
      </html>
    `;

    const text = `
      Hi ${firstName},
      
      You recently requested to reset your password for your FinanceTracker account.
      
      To reset your password, visit: ${resetUrl}
      
      If you did not request a password reset, please ignore this email.
      
      This password reset link will expire in 1 hour.
    `;

    await this.sendEmail({
      to: email,
      subject: 'Reset Your Password - FinanceTracker',
      text,
      html
    });
  }

  async sendWelcomeEmail(email: string, firstName: string): Promise<void> {
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Welcome to FinanceTracker</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
          <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #2563eb;">Welcome to FinanceTracker!</h2>
            <p>Hi ${firstName},</p>
            <p>Welcome to FinanceTracker! We're excited to help you take control of your finances.</p>
            <p>Here's what you can do to get started:</p>
            <ul>
              <li>Add your first account (checking, savings, etc.)</li>
              <li>Create expense and income categories</li>
              <li>Start tracking your transactions</li>
              <li>Set up budgets to reach your financial goals</li>
            </ul>
            <p>If you have any questions, feel free to reach out to our support team.</p>
            <p>Happy tracking!</p>
            <p>The FinanceTracker Team</p>
          </div>
        </body>
      </html>
    `;

    await this.sendEmail({
      to: email,
      subject: 'Welcome to FinanceTracker!',
      html
    });
  }

  async sendBudgetAlert(email: string, firstName: string, budgetName: string, percentage: number): Promise<void> {
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Budget Alert</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
          <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #f59e0b;">Budget Alert</h2>
            <p>Hi ${firstName},</p>
            <p>Your budget "<strong>${budgetName}</strong>" is at ${percentage}% of its limit.</p>
            <p>Consider reviewing your spending to stay within your budget goals.</p>
            <p>Best regards,<br>FinanceTracker</p>
          </div>
        </body>
      </html>
    `;

    await this.sendEmail({
      to: email,
      subject: `Budget Alert: ${budgetName}`,
      html
    });
  }
}

export const emailService = new EmailService();