// Mock SendGrid service for development and testing
// This allows email functionality to work without real SendGrid API key

export interface EmailParams {
  to: string;
  from: string;
  subject: string;
  text?: string;
  html?: string;
}

export interface MockEmailLog {
  id: string;
  timestamp: Date;
  to: string;
  from: string;
  subject: string;
  text?: string;
  html?: string;
  status: 'sent' | 'failed';
}

export class MockSendGridService {
  private emailLogs: MockEmailLog[] = [];

  async sendEmail(params: EmailParams): Promise<boolean> {
    const emailId = `email_mock_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const emailLog: MockEmailLog = {
      id: emailId,
      timestamp: new Date(),
      to: params.to,
      from: params.from,
      subject: params.subject,
      text: params.text,
      html: params.html,
      status: 'sent'
    };

    this.emailLogs.push(emailLog);
    
    console.log(`[MOCK SENDGRID] Email sent successfully:`);
    console.log(`  ID: ${emailId}`);
    console.log(`  To: ${params.to}`);
    console.log(`  From: ${params.from}`);
    console.log(`  Subject: ${params.subject}`);
    console.log(`  Content: ${params.text || params.html?.substring(0, 100) + '...' || 'No content'}`);
    
    return true;
  }

  // Get email logs for testing/debugging
  getEmailLogs(limit: number = 50): MockEmailLog[] {
    return this.emailLogs
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit);
  }

  // Clear email logs
  clearEmailLogs(): void {
    this.emailLogs = [];
    console.log('[MOCK SENDGRID] Email logs cleared');
  }

  // Mock specific email templates for salon platform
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
      from: 'bookings@beautyhub.com',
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
      from: 'reminders@beautyhub.com',
      subject: `Appointment Reminder - ${params.salonName}`,
      html: emailContent,
      text: `Reminder: ${params.serviceName} appointment on ${params.appointmentDate} at ${params.appointmentTime}`
    });
  }
}

export const mockSendGrid = new MockSendGridService();