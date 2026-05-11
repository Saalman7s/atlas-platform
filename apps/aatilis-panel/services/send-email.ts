import nodemailer from 'nodemailer';

interface EmailContent {
  title?: string;
  subtitle?: string;
  buttonLabel?: string;
  buttonUrl?: string;
  description?: string;
}

interface SendEmailOptions {
  to: string;
  subject: string;
  content: EmailContent;
}

function buildHtmlBody(content: EmailContent): string {
  return `
    <!DOCTYPE html>
    <html>
      <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        ${content.title ? `<h1>${content.title}</h1>` : ''}
        ${content.subtitle ? `<p>${content.subtitle}</p>` : ''}
        ${
          content.buttonLabel && content.buttonUrl
            ? `<a href="${content.buttonUrl}" style="background:#0070f3;color:#fff;padding:12px 24px;text-decoration:none;border-radius:5px;display:inline-block;">${content.buttonLabel}</a>`
            : ''
        }
        ${content.description ? `<p style="color:#666;font-size:14px;">${content.description}</p>` : ''}
      </body>
    </html>
  `;
}

export async function sendEmail({ to, subject, content }: SendEmailOptions): Promise<void> {
  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = parseInt(process.env.SMTP_PORT || '587', 10);
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const smtpFrom = process.env.SMTP_FROM || smtpUser;

  if (!smtpHost || !smtpUser || !smtpPass) {
    console.warn('[sendEmail] SMTP not configured. Skipping email to:', to, 'Subject:', subject);
    return;
  }

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  await transporter.sendMail({
    from: smtpFrom,
    to,
    subject,
    html: buildHtmlBody(content),
  });
}
