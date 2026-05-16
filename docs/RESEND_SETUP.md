# Resend Email Setup Guide

This guide will help you set up Resend for sending email notifications in the AM Ford Operations Dashboard.

## 1. Create Resend Account

1. Go to [resend.com](https://resend.com)
2. Sign up for a free account
3. Verify your email address

## 2. Get API Key

1. Log in to your Resend dashboard
2. Navigate to **API Keys** section
3. Click **Create API Key**
4. Give it a name (e.g., "AM Ford Production")
5. Copy the API key (starts with `re_`)
6. **Important:** Save this key securely - you won't be able to see it again

## 3. Verify Your Domain

### Option A: Use Resend's Test Domain (Development Only)
- Resend provides `onboarding@resend.dev` for testing
- Limited to 100 emails/day
- Can only send to your verified email addresses

### Option B: Verify Your Own Domain (Production)
1. In Resend dashboard, go to **Domains**
2. Click **Add Domain**
3. Enter your domain (e.g., `amford.com`)
4. Add the provided DNS records to your domain:
   - **SPF Record** (TXT)
   - **DKIM Record** (TXT)
   - **DMARC Record** (TXT)
5. Wait for DNS propagation (can take up to 48 hours)
6. Click **Verify Domain** in Resend dashboard

## 4. Configure Environment Variables

Create a `.env.local` file in the `am-ford-v2` directory:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# Resend Email Configuration
RESEND_API_KEY=re_your_actual_api_key_here
RESEND_FROM_EMAIL=noreply@yourdomain.com
```

**Important Notes:**
- Replace `re_your_actual_api_key_here` with your actual Resend API key
- Replace `noreply@yourdomain.com` with your verified domain email
- For testing, you can use `onboarding@resend.dev`
- Never commit `.env.local` to version control (it's in `.gitignore`)

## 5. Test Email Configuration

1. Start your development server:
   ```bash
   npm run dev
   ```

2. Navigate to the **Settings** or **Emails** page in the dashboard

3. Use the "Test Email Configuration" feature to send a test email

4. Check your inbox for the test email

## 6. Email Sending Limits

### Free Tier
- 100 emails per day
- 3,000 emails per month
- Rate limit: 10 emails per second

### Paid Plans
- **$20/month**: 50,000 emails/month
- **$80/month**: 100,000 emails/month
- Custom plans available for higher volumes

## 7. Email Templates

The system uses HTML email templates with Ford branding:
- Ford navy blue (#014568) color scheme
- Responsive design
- Professional formatting
- Automatic vehicle details inclusion

## 8. Role-Based Email Routing

Emails are automatically sent to the correct recipients based on their role:

| Stage | Admin | Sales | Service | Detailer |
|-------|-------|-------|---------|----------|
| RO Open | ✓ | ✓ | ✓ | - |
| Approval Sent | ✓ | ✓ | ✓ | - |
| Approval Completed | ✓ | ✓ | ✓ | - |
| Work Completed | ✓ | - | ✓ | ✓ |
| Detail Received | ✓ | - | ✓ | ✓ |
| Detail Completed | ✓ | - | ✓ | ✓ |
| Detail Inspection | ✓ | - | ✓ | ✓ |
| Parked on Lot | ✓ | ✓ | ✓ | - |

**Note:** Admins receive ALL emails regardless of stage.

## 9. Email Logging

All sent emails are logged in the `email_logs` table with:
- Recipient information
- Subject and body
- Send status (sent/failed)
- Timestamp
- Error messages (if failed)

## 10. Troubleshooting

### Email Not Sending
1. Check API key is correct in `.env.local`
2. Verify domain is properly configured
3. Check Resend dashboard for error logs
4. Ensure you haven't exceeded rate limits

### Email Going to Spam
1. Verify SPF, DKIM, and DMARC records
2. Use a verified domain (not test domain)
3. Avoid spam trigger words in subject/body
4. Maintain good sender reputation

### DNS Verification Issues
1. Wait 24-48 hours for DNS propagation
2. Use [DNS Checker](https://dnschecker.org) to verify records
3. Ensure records are added to root domain, not subdomain
4. Contact your DNS provider if issues persist

## 11. Best Practices

1. **Use Verified Domain**: Always use a verified domain in production
2. **Monitor Logs**: Regularly check email logs for failures
3. **Handle Bounces**: Monitor bounce rates in Resend dashboard
4. **Rate Limiting**: Implement delays if sending bulk emails
5. **Unsubscribe**: Add unsubscribe links for marketing emails (not required for transactional)

## 12. Support

- **Resend Documentation**: [resend.com/docs](https://resend.com/docs)
- **Resend Support**: support@resend.com
- **Status Page**: [status.resend.com](https://status.resend.com)

## 13. Migration from Other Services

If migrating from another email service:
1. Update `RESEND_API_KEY` in environment variables
2. Update `RESEND_FROM_EMAIL` with verified domain
3. Test with a few emails first
4. Monitor logs for any issues
5. Gradually increase volume

---

**Setup Complete!** Your email notifications are now powered by Resend.