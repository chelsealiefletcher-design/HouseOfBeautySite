// Production-ready SendGrid service integration
// Uses real SendGrid when configured, mock service in development, or graceful degradation

import { environmentConfig } from '../config/environment';
import { mockSendGrid, type EmailParams, type MockEmailLog } from './mock-sendgrid';

// Real SendGrid integration when API key is configured
class RealSendGridService {
  private sendGrid: any;

  constructor(apiKey: string) {
    // Dynamically import SendGrid only when needed
    const sgMail = require('@sendgrid/mail');
    sgMail.setApiKey(apiKey);
    this.sendGrid = sgMail;
  }

  async sendEmail(params: EmailParams): Promise<boolean> {
    try {
      const msg = {
        to: params.to,
        from: params.from,
        subject: params.subject,
        text: params.text,
        html: params.html,
      };

      await this.sendGrid.send(msg);
      console.log(`[SENDGRID] Email sent successfully to: ${params.to}`);
      return true;
    } catch (error) {
      console.error('[SENDGRID] Error sending email:', error);
      throw error;
    }
  }

  // Get email logs - not applicable for real SendGrid
  getEmailLogs(limit: number = 50): MockEmailLog[] {
    console.warn('[SENDGRID] getEmailLogs called on real SendGrid service - returning empty array');
    return [];
  }

  // Clear email logs - not applicable for real SendGrid
  clearEmailLogs(): void {
    console.warn('[SENDGRID] clearEmailLogs called on real SendGrid service - ignoring');
  }

  async sendBookingConfirmation(params: {
    customerEmail: string;
    salonName: string;
    serviceName: string;
    appointmentDate: string;
    appointmentTime: string;
    totalPrice: number;
  }): Promise<boolean> {
    const emailContent = `
      <h2>Booking Confirmation - ${params.salonName}</h2>
      <p>Dear Customer,</p>
      <p>Your appointment has been confirmed!</p>
      <ul>
        <li><strong>Service:</strong> ${params.serviceName}</li>
        <li><strong>Date:</strong> ${params.appointmentDate}</li>
        <li><strong>Time:</strong> ${params.appointmentTime}</li>
        <li><strong>Total:</strong> £${params.totalPrice.toFixed(2)}</li>
      </ul>
      <p>We look forward to seeing you!</p>
      <p>Best regards,<br>${params.salonName}</p>
    `;

    return this.sendEmail({
      to: params.customerEmail,
      from: 'bookings@beautyhub.com', // In production, this should come from configuration
      subject: `Booking Confirmation - ${params.salonName}`,
      html: emailContent,
      text: `Booking Confirmation for ${params.serviceName} on ${params.appointmentDate} at ${params.appointmentTime}. Total: £${params.totalPrice.toFixed(2)}`
    });
  }

  async sendAppointmentReminder(params: {
    customerEmail: string;
    salonName: string;
    serviceName: string;
    appointmentDate: string;
    appointmentTime: string;
  }): Promise<boolean> {
    const emailContent = `
      <h2>Appointment Reminder - ${params.salonName}</h2>
      <p>Dear Customer,</p>
      <p>This is a friendly reminder about your upcoming appointment:</p>
      <ul>
        <li><strong>Service:</strong> ${params.serviceName}</li>
        <li><strong>Date:</strong> ${params.appointmentDate}</li>
        <li><strong>Time:</strong> ${params.appointmentTime}</li>
      </ul>
      <p>We look forward to seeing you!</p>
      <p>Best regards,<br>${params.salonName}</p>
    `;

    return this.sendEmail({
      to: params.customerEmail,
      from: 'reminders@beautyhub.com', // In production, this should come from configuration
      subject: `Appointment Reminder - ${params.salonName}`,
      html: emailContent,
      text: `Reminder: ${params.serviceName} appointment on ${params.appointmentDate} at ${params.appointmentTime}`
    });
  }
}

// Service unavailable handler for production when SendGrid is not configured
class UnavailableSendGridService {
  private logUnavailableWarning(action: string): void {
    console.warn(`⚠️  Email service not configured - cannot ${action}. Emails will not be sent.`);
  }

  async sendEmail(params: EmailParams): Promise<boolean> {
    this.logUnavailableWarning('send email');
    // In production, you might want to log this to a monitoring service
    console.log(`📧 Would have sent email to ${params.to}: ${params.subject}`);
    return false; // Return false to indicate email was not sent
  }

  getEmailLogs(limit: number = 50): MockEmailLog[] {
    return [];
  }

  clearEmailLogs(): void {
    // No-op
  }

  async sendBookingConfirmation(params: {
    customerEmail: string;
    salonName: string;
    serviceName: string;
    appointmentDate: string;
    appointmentTime: string;
    totalPrice: number;
  }): Promise<boolean> {
    this.logUnavailableWarning('send booking confirmation');
    console.log(`📧 Would have sent booking confirmation to ${params.customerEmail} for ${params.salonName}`);
    return false;
  }

  async sendAppointmentReminder(params: {
    customerEmail: string;
    salonName: string;
    serviceName: string;
    appointmentDate: string;
    appointmentTime: string;
  }): Promise<boolean> {
    this.logUnavailableWarning('send appointment reminder');
    console.log(`📧 Would have sent reminder to ${params.customerEmail} for ${params.salonName}`);
    return false;
  }
}

// Factory function to create the appropriate SendGrid service
function createSendGridService() {
  const config = environmentConfig;
  
  if (config.sendGrid.isConfigured && config.sendGrid.apiKey) {
    // Use real SendGrid service
    return new RealSendGridService(config.sendGrid.apiKey);
  } else if (config.isDevelopment) {
    // Use mock service in development
    console.log('🔄 Using mock SendGrid service for development');
    return mockSendGrid;
  } else {
    // Service unavailable in production - graceful degradation
    console.warn('❌ SendGrid service not configured - email features will log only');
    return new UnavailableSendGridService();
  }
}

// Export the configured SendGrid service
export const sendGridService = createSendGridService();

// Type exports for compatibility
export type { EmailParams, MockEmailLog as EmailLog } from './mock-sendgrid';