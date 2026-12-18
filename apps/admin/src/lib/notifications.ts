/**
 * Free-tier notification helpers (EmailJS + TextBee SMS)
 * Called when Admin updates an order status, approves/rejects a dealer, or updates a service ticket.
 */

export async function sendEmailAlert(params: {
  toEmail: string;
  toName: string;
  subject: string;
  message: string;
}): Promise<{ ok: boolean; detail: string }> {
  if (!params.toEmail) {
    return { ok: false, detail: 'Missing recipient email' };
  }

  // 1. Try Nodemailer API route first (Gmail SMTP)
  try {
    const res = await fetch('/api/send-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (res.ok) {
      return { ok: true, detail: 'Email sent via Nodemailer' };
    }
  } catch {
    // Fall through to EmailJS fallback
  }

  // 2. Fallback to EmailJS if configured
  const serviceId = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;
  const templateId = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID;
  const publicKey = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;

  if (!serviceId || !templateId || !publicKey) {
    return { ok: false, detail: 'Neither Nodemailer SMTP nor EmailJS is configured' };
  }

  try {
    const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: serviceId,
        template_id: templateId,
        user_id: publicKey,
        template_params: {
          to_email: params.toEmail,
          to_name: params.toName,
          subject: params.subject,
          message: params.message,
        },
      }),
    });
    return { ok: res.ok, detail: res.ok ? 'Email sent' : `EmailJS HTTP ${res.status}` };
  } catch (err) {
    return { ok: false, detail: err instanceof Error ? err.message : 'EmailJS error' };
  }
}

export async function sendSmsAlert(params: {
  phone: string;
  message: string;
}): Promise<{ ok: boolean; detail: string }> {
  const apiKey = process.env.NEXT_PUBLIC_TEXTBEE_API_KEY;
  const deviceId = process.env.NEXT_PUBLIC_TEXTBEE_DEVICE_ID;

  if (!apiKey || !deviceId || !params.phone) {
    return { ok: false, detail: 'TextBee not configured or missing phone' };
  }

  try {
    const res = await fetch(`https://api.textbee.dev/api/v1/gateway/devices/${deviceId}/send-sms`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
      },
      body: JSON.stringify({
        recipients: [params.phone],
        message: params.message,
      }),
    });
    return { ok: res.ok, detail: res.ok ? 'SMS sent' : `TextBee HTTP ${res.status}` };
  } catch (err) {
    return { ok: false, detail: err instanceof Error ? err.message : 'TextBee error' };
  }
}
