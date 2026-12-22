import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentAdmin } from '@/lib/auth';
import { sendFormNotification } from '@/lib/email';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const body = await request.json();
    const fullName = (body.fullName || body.name || '').trim();
    const email = (body.email || '').trim();
    const phoneNumber = (body.phoneNumber || body.phone || '').trim();
    const businessName = (body.businessName || '').trim();
    const industry = (body.industry || '').trim();
    const businessAge = (body.businessAge || '').trim();
    const monthlyRevenue = (body.monthlyRevenue || '').trim();
    const serviceNeeded = (body.serviceNeeded || body.service || '').trim();
    const subject = (body.subject || '').trim();
    const message = (body.message || '').trim();

    if (!fullName || !phoneNumber) {
      return NextResponse.json({ error: 'Full Name and Phone Number are required' }, { status: 400 });
    }

    let inquiry = null;
    try {
      inquiry = await prisma.inquiry.create({
        data: {
          fullName,
          email,
          phoneNumber,
          subject,
          message,
          businessName,
          industry,
          businessAge,
          monthlyRevenue,
          serviceNeeded,
        },
      });
    } catch (dbError) {
      console.error('Inquiry save to database failed:', dbError.message);
    }

    const { emailSent } = await sendFormNotification({
      formName: 'Website Enquiry',
      replyTo: email || undefined,
      fields: [
        ['Full Name', fullName],
        ['Phone', phoneNumber],
        ['Email', email],
        ['Service Needed', serviceNeeded],
        ['Business Name', businessName],
        ['Industry', industry],
        ['Business Age', businessAge],
        ['Monthly Revenue', monthlyRevenue],
        ['Subject', subject],
        ['Message', message],
        ['Page', request.headers.get('referer') || ''],
      ],
    });

    if (!inquiry && !emailSent) {
      return NextResponse.json({ error: 'Failed to submit form' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'Your inquiry has been submitted successfully! Our team will contact you shortly.',
      inquiryId: inquiry?.id ?? null,
    }, { status: 201 });
  } catch (error) {
    console.error('Inquiry submission error:', error);
    return NextResponse.json({ error: 'Failed to submit form' }, { status: 500 });
  }
}

export async function GET(request) {
  const admin = getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const inquiries = await prisma.inquiry.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(inquiries);
  } catch (error) {
    console.error('Fetch inquiries error:', error);
    return NextResponse.json({ error: 'Failed to fetch inquiries' }, { status: 500 });
  }
}
