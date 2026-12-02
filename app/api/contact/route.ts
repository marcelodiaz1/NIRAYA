import { NextResponse } from 'next/server';
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      name,
      email,
      inquiryType,
      subject,
      message,
      locale,
    } = body as {
      name?: string;
      email?: string;
      inquiryType?: string;
      subject?: string;
      message?: string;
      locale?: string;
    };

    if (!name?.trim() || !email?.trim() || !message?.trim()) {
      return NextResponse.json(
        { error: 'Name, email, and message are required.' },
        { status: 400 }
      );
    }

    const recipient = process.env.CONTACT_RECIPIENT_EMAIL || 'marcelo.diaz.santis@gmail.com';

    const { error } = await resend.emails.send({
      from: 'NIRAYA Contact <onboarding@resend.dev>',
      to: [recipient],
      replyTo: email.trim(),
      subject: `[NIRAYA - ${inquiryType || 'General'}] ${subject?.trim() || `Message from ${name.trim()}`}`,
      text: [
        `New inquiry from NIRAYA (${locale || 'en'})`,
        `----------------------------------------`,
        `Name: ${name.trim()}`,
        `Email: ${email.trim()}`,
        `Inquiry Type: ${inquiryType || 'General'}`,
        `Subject: ${subject?.trim() || 'N/A'}`,
        ``,
        `Message:`,
        message.trim(),
      ].join('\n'),
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: 'Failed to send message.' },
      { status: 500 }
    );
  }
}