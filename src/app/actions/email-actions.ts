'use server'

import { createClient } from '@/lib/supabase/server'
import { UserCredential, Vehicle, EmailLog, ServiceItem, EmailAttachment } from '@/types/vehicle'
import transporter, { DEFAULT_FROM_EMAIL } from '@/lib/mail'

/**
 * ROLES Mapping in Credentials:
 * 0 = Admin (receives ALL stage emails)
 * 1 = Sales (receives Intake, RO open, Approval, and Lot Parking)
 * 2 = Service (receives RO open, Approval, Work, and Detailing)
 * 3 = Detailer (receives Work Completion and Detailing stages)
 */

/**
 * Get active users from credentials table based on role logic for a specific stage
 */
export async function getRecipientsForStage(stageName: string): Promise<UserCredential[]> {
  try {
    const supabase = await createClient()
    
    const { data: allUsers, error } = await supabase
      .from('credentials')
      .select('*');

    if (error || !allUsers) {
      console.error('Error fetching stage recipients:', error)
      return []
    }

    // Filter by status (case-insensitive)
    const activeUsers = allUsers.filter(u => u.status?.toLowerCase() === 'active')
    
    const recipients: UserCredential[] = []
    const enabledStages = [
      'intake', 
      'approval_sent', 
      'approval_completed', 
      'detail_received'
    ];

    // If stage is not in our enabled list, send nothing (total silence)
    if (!enabledStages.includes(stageName)) {
      console.log(`ℹ Stage "${stageName}" is not enabled for email notifications.`);
      return []
    }

    // 1. Admins (Role 0) receive all enabled stage emails
    const admins = activeUsers.filter(u => u.role === 0)
    recipients.push(...admins)

    // 2. Stage-specific logic for team members
    switch (stageName) {
      case 'intake':
        // Intake: Send to Service (Role 2)
        recipients.push(...activeUsers.filter(u => u.role === 2))
        break

      case 'ro_open_ahmer':
        // RO Opened: Send to Sales (Role 1) to notify them it started
        recipients.push(...activeUsers.filter(u => u.role === 1))
        break

      case 'approval_sent':
        // Approval Sent: Send to Sales (Role 1)
        recipients.push(...activeUsers.filter(u => u.role === 1))
        break

      case 'approval_completed':
        // Finalize Approval: Send to Sales & Service (Role 1 & 2)
        recipients.push(...activeUsers.filter(u => u.role === 1 || u.role === 2))
        break
        
      case 'work_completed':
        // Work Finished: Send to Service (Role 2) and Sales (Role 1)
        recipients.push(...activeUsers.filter(u => u.role === 1 || u.role === 2))
        break

      case 'detail_received':
        // Enters Detail: Send to Detailer (Role 3)
        recipients.push(...activeUsers.filter(u => u.role === 3))
        break
      
      case 'detail_completed':
      case 'detail_inspection':
        // Detail Progress: Send to Service (Role 2)
        recipients.push(...activeUsers.filter(u => u.role === 2))
        break

      case 'parked_on_lot':
        // Work Complete (Final): Send to All except Detailer (Sales & Service)
        recipients.push(...activeUsers.filter(u => u.role === 1 || u.role === 2))
        break

      default:
        break
    }

    // Remove duplicates based on email
    const uniqueRecipients = recipients.filter((user, index, self) =>
      index === self.findIndex((u) => u.email === user.email)
    )

    console.log(`[RECIPIENTS] Stage: ${stageName}, Found: ${uniqueRecipients.length}, List: ${uniqueRecipients.map(u => u.email).join(', ')}`)

    return uniqueRecipients
  } catch (error) {
    console.error('Get recipients for stage error:', error)
    return []
  }
}

/**
 * Send email to stage-specific recipients using Nodemailer (Gmail)
 */
export async function sendStageEmail(
  stageName: string,
  subject: string,
  body: string,
  vehicleId?: string,
  attachments?: EmailAttachment[]
): Promise<{ success: boolean; message: string; sentCount: number }> {
  try {
    const supabase = await createClient()
    
    const recipients = await getRecipientsForStage(stageName)
    
    if (recipients.length === 0) {
      console.log(`ℹ No active users found to receive ${stageName} notifications.`)
      return { success: false, message: 'No active recipients found', sentCount: 0 }
    }

    let sentCount = 0
    const errors: string[] = []

    for (const recipient of recipients) {
      try {
        if (!DEFAULT_FROM_EMAIL || DEFAULT_FROM_EMAIL === 'noreply@amford.com') {
          console.error('CRITICAL: GMAIL_USER is not configured in environment variables.');
        }

        await transporter.sendMail({
          from: `"AM FORD OPERATIONS" <${DEFAULT_FROM_EMAIL}>`,
          to: recipient.email,
          subject: subject,
          html: body,
          attachments: attachments || []
        })

        sentCount++
        await supabase.from('email_logs').insert({
          vehicle_id: vehicleId || null,
          recipient_email: recipient.email,
          recipient_name: recipient.name,
          subject,
          body,
          email_type: 'stage_completion',
          stage_name: stageName,
          status: 'sent',
          sent_at: new Date().toISOString()
        })
        console.log(`✓ Notification sent to ${recipient.email} (Role: ${recipient.role})`)
      } catch (emailError) {
        console.error(`Fatal email error for ${recipient.email}:`, emailError)
        errors.push(`${recipient.email}: ${emailError instanceof Error ? emailError.message : 'System Error'}`)
        
        await supabase.from('email_logs').insert({
          vehicle_id: vehicleId || null,
          recipient_email: recipient.email,
          recipient_name: recipient.name,
          subject,
          body,
          email_type: 'stage_completion',
          stage_name: stageName,
          status: 'failed',
          error_message: emailError instanceof Error ? emailError.message : 'SMTP Error',
          sent_at: new Date().toISOString()
        })
      }
    }

    return {
      success: sentCount > 0,
      message: `Notifications sent to ${sentCount} user(s)${errors.length > 0 ? `. Errors: ${errors.join(', ')}` : ''}`,
      sentCount
    }
  } catch (error) {
    console.error('Send stage email error:', error)
    return { success: false, message: 'Failed to dispatch notifications', sentCount: 0 }
  }
} // ← sendStageEmail closes here (was missing, causing the next function to be nested inside)

/**
 * Send stage completion notification with vehicle context
 */
export async function sendStageCompletionEmail(
  vehicle: Vehicle,
  stageName: string,
  completedBy: string
): Promise<{ success: boolean; message: string }> {
  try {
    const stageLabels: Record<string, string> = {
      'intake': 'New Vehicle Intake',
      'ro_open_ahmer': 'RO Opened',
      'approval_sent': 'Approval Sent (Manager Sign-off Required)',
      'approval_completed': 'Approval Completed',
      'work_completed': 'Work Completed',
      'detail_received': 'Detail Received',
      'detail_completed': 'Detail Completed',
      'detail_inspection': 'Detail Inspection',
      'parked_on_lot': 'Parked on Lot'
    }

    const subject = `[STAGED] ${stageLabels[stageName] || stageName} - ${vehicle.stock}`
    
    let servicesHtml = '';
    const attachments: EmailAttachment[] = [];
    let verdictHtml = '';
    
    if (stageName === 'approval_sent' || stageName === 'approval_completed') {
      try {
        const services = vehicle.services_json ? JSON.parse(vehicle.services_json) as ServiceItem[] : [];
        if (services.length > 0) {
          const isFinal = stageName === 'approval_completed';
          const totalAuthorized = services
            .filter((s: ServiceItem) => !isFinal || s.status === 'approved')
            .reduce((sum: number, s: ServiceItem) => {
              const val = typeof s.cost === 'string' ? s.cost.replace(/[^0-9.]/g, '') : String(s.cost || '0');
              const parsed = parseFloat(val);
              return sum + (isNaN(parsed) ? 0 : parsed);
            }, 0);

          verdictHtml = isFinal ? `
            <div style="margin-bottom: 25px; padding: 20px; background: #f0fdf4; border: 1px solid #dcfce7; border-radius: 12px;">
              <p style="margin: 0; font-size: 11px; color: #166534; font-weight: 800; text-transform: uppercase; letter-spacing: 1px;">Manager Verdict</p>
              <h4 style="margin: 5px 0; color: #166534; font-size: 18px; font-weight: 800;">APPROVED</h4>
              <p style="margin: 10px 0 0 0; font-size: 11px; color: #166534; font-weight: 800; text-transform: uppercase;">Total Authorized Value</p>
              <h3 style="margin: 2px 0 0 0; color: #166534; font-size: 24px; font-weight: 900;">${totalAuthorized.toFixed(2)}</h3>
            </div>
          ` : '';

          servicesHtml = `
            <div style="margin: 25px 0; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
              <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
                <thead style="background: #f8fafc; border-bottom: 1px solid #e2e8f0;">
                  <tr>
                    <th style="padding: 12px; text-align: left; color: #64748b; font-weight: 800; text-transform: uppercase;">Code</th>
                    <th style="padding: 12px; text-align: left; color: #64748b; font-weight: 800; text-transform: uppercase;">Description</th>
                    ${isFinal ? '<th style="padding: 12px; text-align: center; color: #64748b; font-weight: 800; text-transform: uppercase;">Status</th>' : ''}
                    <th style="padding: 12px; text-align: right; color: #64748b; font-weight: 800; text-transform: uppercase;">Cost</th>
                  </tr>
                </thead>
                <tbody style="color: #334155;">
                  ${services.map((s: ServiceItem) => `
                    <tr style="border-bottom: 1px solid #f1f5f9;">
                      <td style="padding: 12px; font-weight: 700;">${s.code}</td>
                      <td style="padding: 12px;">
                        <div>${s.description}</div>
                        ${s.remarks ? `<div style="font-size: 11px; color: #94a3b8; font-style: italic; margin-top: 4px;">Note: ${s.remarks}</div>` : ''}
                      </td>
                      ${isFinal ? `<td style="padding: 12px; text-align: center;"><span style="background: ${s.status === 'approved' ? '#f0fdf4' : '#fef2f2'}; color: ${s.status === 'approved' ? '#166534' : '#991b1b'}; padding: 4px 8px; border-radius: 6px; font-size: 10px; font-weight: 800; text-transform: uppercase;">${s.status || 'APPROVED'}</span></td>` : ''}
                      <td style="padding: 12px; text-align: right; font-weight: 800; color: #004b6a;">$${parseFloat(String(s.cost || 0)).toFixed(2)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `;
        }
      } catch (e) {
        console.error('Failed to parse services for email:', e);
      }
    }

    // Attach PDF for approval stages if available
    const isApprovalStage = stageName === 'approval_sent' || stageName === 'approval_completed';
    if (isApprovalStage && vehicle.service_pdf_url) {
      attachments.push({
        filename: `Authorization_${vehicle.stock}.pdf`,
        path: vehicle.service_pdf_url
      });
    }

    const dashboardUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://am-ford-v2.vercel.app';

    const body = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background: white;">
        <div style="background: #004b6a; padding: 30px; color: white;">
          <h2 style="margin: 0; font-size: 20px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px;">AM FORD OPERATIONS</h2>
          <p style="margin: 5px 0 0 0; opacity: 0.7; font-size: 12px; font-weight: 600;">Automated Workflow Notification</p>
        </div>
        <div style="padding: 40px;">
          <p style="margin-top: 0; color: #64748b; font-size: 14px;">The following vehicle has advanced to a new stage:</p>
          
          <div style="background: #f8fafc; padding: 25px; border-radius: 12px; border: 1px solid #f1f5f9; margin: 25px 0;">
            <h3 style="margin-top: 0; color: #004b6a; font-size: 16px; font-weight: 800; text-transform: uppercase;">${stageLabels[stageName] || stageName}</h3>
            
            ${verdictHtml}

            <p style="margin: 15px 0 5px 0; font-size: 11px; color: #94a3b8; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">Vehicle Information</p>
            <p style="margin: 0; font-size: 16px; font-weight: 800; color: #1e293b;">${vehicle.year} ${vehicle.make} ${vehicle.model}</p>
            <p style="margin: 4px 0 0 0; font-size: 13px; color: #64748b;">Stock #: <strong>${vehicle.stock}</strong></p>
            
            ${servicesHtml}

            <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #e2e8f0;">
              <p style="margin: 0; font-size: 11px; color: #94a3b8; font-weight: 700; text-transform: uppercase;">Processed By</p>
              <p style="margin: 4px 0 0 0; font-size: 14px; color: #1e293b; font-weight: 600;">${completedBy}</p>
            </div>
          </div>
          
          <div style="text-align: center; margin-top: 35px;">
            <a href="${dashboardUrl}/dashboard" style="background: #004b6a; color: white; padding: 16px 30px; text-decoration: none; border-radius: 8px; font-weight: 800; font-size: 13px; text-transform: uppercase; letter-spacing: 1px; display: inline-block;">
              ${stageName === 'approval_completed' ? 'View Final Audit Trail' : 'Access Command Center'}
            </a>
          </div>

          <p style="color: #94a3b8; font-size: 10px; text-align: center; margin-top: 40px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px;">
            Workshop Operations • Security Verified Notification. Do not reply.
          </p>
        </div>
      </div>
    `

    const result = await sendStageEmail(stageName, subject, body, vehicle.id, attachments)
    return { success: result.success, message: result.message }
  } catch (error) {
    console.error('Send stage completion email error:', error)
    return { success: false, message: 'Notification dispatch failed' }
  }
}

/**
 * Get email logs for transparency (Admin usage)
 */
export async function getEmailLogs(
  vehicleId?: string,
  limit: number = 50
): Promise<{ logs: EmailLog[]; error?: string }> {
  try {
    const supabase = await createClient()
    let query = supabase.from('email_logs').select('*').order('sent_at', { ascending: false }).limit(limit)
    if (vehicleId) query = query.eq('vehicle_id', vehicleId)
    const { data, error } = await query
    if (error) return { logs: [], error: error.message }
    return { logs: data || [] }
  } catch (error) {
    console.error('Get email logs error:', error)
    return { logs: [], error: 'Failed to fetch audit logs' }
  }
}