import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/auth-options';
import prisma from '@/lib/prisma';
import { sendSMS } from '@/lib/sms';

export const runtime = 'nodejs';

/**
 * GET /api/sms/templates
 * Get all SMS templates
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 },
      );
    }

    const templates = await prisma.sMSTemplate.findMany({
      select: {
        id: true,
        name: true,
        content: true,
        variables: true,
      },
    });

    return NextResponse.json({
      success: true,
      templates,
      count: templates.length,
    });
  } catch (error) {
    console.error('Get SMS templates error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch templates' },
      { status: 500 },
    );
  }
}

/**
 * POST /api/sms/send
 * Send an SMS message
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 },
      );
    }

    const { phoneNumber, message, templateId, variables } = await request.json();

    if (!phoneNumber || (!message && !templateId)) {
      return NextResponse.json(
        { error: 'Phone number and (message or templateId) are required' },
        { status: 400 },
      );
    }

    let finalMessage = message;

    // If using a template, get the template content
    if (templateId) {
      const template = await prisma.sMSTemplate.findUnique({
        where: { id: templateId },
      });

      if (!template) {
        return NextResponse.json(
          { error: 'Template not found' },
          { status: 404 },
        );
      }

      // Replace variables
      finalMessage = template.content;
      if (variables) {
        Object.entries(variables).forEach(([key, value]) => {
          finalMessage = finalMessage.replace(`{{${key}}}`, String(value));
        });
      }
    }

    const smsLog = await prisma.sMSLog.create({
      data: {
        userId: session.user.id,
        phoneNumber,
        message: finalMessage,
        status: 'PENDING',
        provider: 'SMS_IR',
      },
    });

    const result = await sendSMS(phoneNumber, finalMessage);

    const updatedLog = await prisma.sMSLog.update({
      where: { id: smsLog.id },
      data: result.success
        ? { status: 'SENT', sentAt: new Date() }
        : { status: 'FAILED' },
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to send SMS', smsLog: updatedLog },
        { status: 502 },
      );
    }

    return NextResponse.json({
      success: true,
      smsLog: updatedLog,
      message: 'SMS sent',
    });
  } catch (error) {
    console.error('Send SMS error:', error);
    return NextResponse.json(
      { error: 'Failed to send SMS' },
      { status: 500 },
    );
  }
}
