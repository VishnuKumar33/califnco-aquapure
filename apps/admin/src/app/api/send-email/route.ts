import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: Request) {
  try {
    const { toEmail, toName, subject, message } = await req.json();

    if (!toEmail || !subject || !message) {
      return NextResponse.json(
        { ok: false, detail: 'Missing toEmail, subject, or message' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!user || !pass) {
      return NextResponse.json(
        { ok: false, detail: 'SMTP_USER / SMTP_PASS not configured' },
        { status: 503, headers: CORS_HEADERS }
      );
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass },
    });

    await transporter.sendMail({
      from: `"Califnco AquaPure" <${user}>`,
      to: toEmail,
      subject,
      text: `Hi ${toName || 'Customer'},\n\n${message}\n\nRegards,\nCalifnco AquaPure`,
      html: `
        <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:20px;border:1px solid #e2e8f0;border-radius:12px;">
          <h2 style="color:#0284c7;margin-top:0;">Califnco AquaPure</h2>
          <p>Hi <strong>${toName || 'Customer'}</strong>,</p>
          <p style="font-size:15px;line-height:1.5;color:#1e293b;">${message}</p>
          <hr style="border:none;border-top:1px solid #e2e8f0;margin:20px 0;" />
          <p style="font-size:12px;color:#64748b;">Automated alert from Califnco AquaPure</p>
        </div>
      `,
    });

    return NextResponse.json(
      { ok: true, detail: 'Email sent via Nodemailer' },
      { headers: CORS_HEADERS }
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, detail: err instanceof Error ? err.message : 'Nodemailer error' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
