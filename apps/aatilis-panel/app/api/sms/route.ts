import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/auth-options';
import prisma from '@/lib/prisma';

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

    // Log SMS (TODO: integrate with SMS.ir)
    const smsLog = await prisma.sMSLog.create({
      data: {
        userId: session.user.id,
        phoneNumber,
        message: finalMessage,
        status: 'PENDING', // Will be updated by payment/API
        provider: 'sms-ir',
      },
    });

    return NextResponse.json({
      success: true,
      smsLog,
      message: 'SMS queued for sending',
    });
  } catch (error) {
    console.error('Send SMS error:', error);
    return NextResponse.json(
      { error: 'Failed to send SMS' },
      { status: 500 },
    );
  }
}
