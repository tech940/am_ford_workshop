# AM Ford Operational Dashboard (v2) - Project Context

## 1. Project Overview
The AM Ford Operational Dashboard is a high-performance, real-time workshop management system designed to track vehicles through every stage of the dealership's service and detailing lifecycle. It provides a centralized command center for monitoring throughput, identifying bottlenecks, and managing operational workflows.

**Current Status**: Production-ready with complete authentication, workflow management, email notifications, analytics, and real-time team chat.

## 2. Technical Stack
- **Framework**: Next.js 16.2.6 (App Router) with TypeScript
- **Styling**: Tailwind CSS with Ford brand colors (#014568)
- **Database**: Supabase (PostgreSQL) with Row Level Security (RLS)
- **Real-time Chat**: Convex (WebSocket-based messaging)
- **Authentication**: Supabase Auth (Admin-only user creation, no public signup)
- **Email Service**: Resend (for automated notifications)
- **AI Integration**: Groq API (Llama 3.1) for PDF analysis
- **Icons**: Lucide React
- **State Management**: React Server Actions
- **UI Components**: Custom-built with light theme and responsive design

## 3. Core Modules & Features

### A. Dashboard (Main Command Center)
- **Real-time Stats**: Active units, inventory count, bottleneck detection, finalized vehicles
- **Workshop Health**: Visual efficiency indicators
- **Quick Actions**: Direct access to critical workflows
- **Priority Management**: Vehicle prioritization system

### B. Pipeline Tracking (Operational Workflow)
**8 Workflow Stages:**
1. **RO Open** (Ahmer) - Repair order creation
2. **Approval Sent** - Customer approval request
3. **Approval Completed** - Customer approval received
4. **Work Completed** - Service work finished
5. **Detail Received** - Vehicle sent to detailing
6. **Detail Completed** - Detailing finished
7. **Detail Inspection** - Quality check
8. **Parked on Lot** - Ready for customer pickup

**Features:**
- Single-column accordion layout
- Vehicle cards with stock info and status
- SLA monitoring with planned vs actual times
- Stage-specific delay calculations
- Action buttons for stage progression

### C. Analytics Suite
- **Delay Analytics**: Stage-by-stage bottleneck identification
- **Performance Metrics**: Revenue tracking, source analysis
- **Time-based Reports**: Business day calculations
- **Visual Charts**: Glassmorphism cards with data visualization

### D. Administrative Management
- **User Management**: Create and manage staff (Admin, Sales, Service, Detailer)
- **Email Recipients**: Configure notification recipients by role
- **Workflow Settings**: Set SLA targets for each stage (minutes/hours/days)
- **System Configuration**: Global settings and preferences

### E. AI Assistant
- **Query Interface**: Natural language queries about operations
- **Bottleneck Detection**: AI-powered insights
- **Recommendations**: Automated suggestions for improvements

### F. Workshop Management
- **Vehicle Intake**: Add new vehicles to the system
- **Document Management**: Upload and track repair orders, invoices, photos
- **Service Tracking**: Line-item service management
- **PDF Analysis**: AI-powered service extraction from uploaded PDFs

### G. Real-time Team Chat & Notifications (NEW)
- **WhatsApp-style Interface**: Familiar green theme and layout for direct messaging.
- **Live Notifications Hub**: Global notification feed in the Navbar with real-time Supabase broadcasting.
- **Deep-Linked Alerts**: Clicking a notification automatically identifies the vehicle and opens its specific remark history.
- **Self-Filtering Logic**: Smart suppression system that filters out a user's own actions from their notification feed.
- **Remark Command Center**: High-fidelity split-screen modal for side-by-side history review and response broadcasting.
- **Read Receipts & Badges**: Visual indicators for unread alerts and message status.
- **Online Status**: Real-time presence tracking via Convex.

## 4. Database Architecture (Supabase)

### Core Tables (11 Total):
1. **credentials** - User authentication and roles
   - Roles: 0=Admin, 1=Sales, 2=Service, 3=Detailer
   - Admin-only user creation (no public signup)

2. **vehicles** - Vehicle tracking with 47 columns
   - Basic info: stock, model, year, make, source, mileage
   - Workflow fields: 8 stages × (planned, actual, by) = 24 fields
   - Detailing time tracking
   - Priority management

3. **remarks_log** - Stage-specific comments

4. **email_recipients** - Notification configuration
   - Role-based routing (Admin gets all emails)

5. **workflow_settings** - SLA configuration per stage

6. **vehicle_services** - Service line items with approval status

7. **vehicle_documents** - File attachments (RO, invoices, photos)

8. **user_sessions** - Session management

9. **email_logs** - Email delivery tracking

10. **automation_logs** - System automation tracking

11. **notifications** - Persistent real-time alert storage
    - type: 'remark' | 'system'
    - title, message, vehicle_id, user_name
    - Real-time broadcasting via Supabase Channels


### Convex (Real-time) - Chat Data
12. **users** - Chat users synced from Supabase
    - clerkId (Supabase user ID), name, email, avatar
    - isOnline, lastSeen timestamps

13. **conversations** - Chat conversations
    - participants array, lastMessage, lastMessageTime
    - createdAt timestamp

14. **messages** - Chat messages
    - conversationId, senderId, content, timestamp
    - isRead status for read receipts

15. **unreadCounts** - Unread message tracking
    - userId, conversationId, count
    - Indexed for fast queries

15. **ai_query_logs** - AI assistant usage tracking

### Key Features:
- Row Level Security (RLS) enabled on all tables
- Automatic timestamp triggers
- Business day calculation functions
- Indexes for performance optimization

## 5. Authentication & Authorization

### Authentication Flow:
1. **No Public Signup** - Only admins can create users
2. **Login Only** - Users login with email/password
3. **Role-Based Access** - Different permissions per role
4. **Session Management** - Secure session handling

### User Roles:
- **Admin (0)**: Full system access, user management, all emails
- **Sales (1)**: Intake, RO, approval stages, lot parking
- **Service (2)**: Work completion, approvals, detailing coordination
- **Detailer (3)**: Detailing stages only

## 6. Email Notification System

### Email Service: Resend
- **Configuration**: API key and sender email in `.env.local`
- **HTML Templates**: Ford-branded email templates
- **Logging**: All emails logged to database

### Role-Based Email Routing:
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

**Note**: Admin receives ALL emails regardless of stage.

## 7. Workflow Timing Logic

### Key Principles:
1. **Stage-Based Delays**: Delay calculated from previous stage completion, NOT intake time
2. **Business Days**: Weekends excluded from calculations
3. **Planned Time**: Calculated when vehicle ENTERS a stage
4. **Actual Time**: Recorded when stage is COMPLETED
5. **Automatic Recalculation**: Deadlines update on stage completion

### Example:
- Vehicle intake: 10:00 PM
- RO Open setting: 1 minute
- RO Open planned: 10:01 PM (from intake)
- RO Open actual: 10:02 PM
- **Delay**: 1 minute (10:02 - 10:01)
- Approval Sent planned: 10:02 PM + 24 hours (from RO Open actual)

## 8. Design & UI Principles

### Theme:
- **Light Theme**: White backgrounds, clean design
- **Ford Brand Color**: #014568 (navy blue)
- **Accent Colors**: Blue for actions, red for delays, green for completion

### Navigation:
- **Light Sidebar**: White background with Ford blue accents
- **3-Column Grid Menu**: Compact, organized layout
- **Card-Based Items**: Clean, modern design
- **Active Indicators**: Blue highlights for current page

### Components:
- **Top Loading Bar**: YouTube-style progress indicator
- **Modals**: Stage-specific action modals
- **Tables**: Responsive data tables with sorting
- **Forms**: Clean input fields with validation
- **Buttons**: Consistent styling with hover effects

## 9. File Structure

```
am-ford-v2/
├── src/
│   ├── app/
│   │   ├── actions/           # Server actions (8 files)
│   │   │   ├── auth-actions.ts
│   │   │   ├── email-actions.ts
│   │   │   ├── vehicle-actions.ts
│   │   │   ├── settings-actions.ts
│   │   │   ├── analytics-actions.ts
│   │   │   ├── document-actions.ts
│   │   │   ├── priority-actions.ts
│   │   │   └── ai-actions.ts
│   │   ├── dashboard/         # Main dashboard
│   │   ├── pipeline/          # Workflow tracking
│   │   ├── analytics/         # Analytics & reports
│   │   ├── workshop/          # Vehicle intake
│   │   ├── insights/          # AI insights
│   │   ├── users/             # User management
│   │   ├── emails/            # Email config
│   │   ├── settings/          # System settings
│   │   ├── login/             # Login page
│   │   └── layout.tsx         # Root layout
│   ├── components/
│   │   ├── navbar.tsx         # Top navigation
│   │   ├── sidebar.tsx        # Side navigation
│   │   ├── top-loader.tsx     # Loading bar
│   │   └── modals/            # Action modals (9 files)
│   ├── lib/
│   │   ├── supabase/          # Supabase clients
│   │   ├── resend.ts          # Email config
│   │   ├── helpers.ts         # Utility functions
│   │   └── utils.ts           # General utilities
│   └── types/
│       └── vehicle.ts         # TypeScript types
├── docs/
│   ├── supabase_schema_enhanced.sql  # Database schema
│   └── RESEND_SETUP.md              # Email setup guide
├── .env.example               # Environment template
└── package.json
```

## 10. Environment Variables

Required in `.env.local`:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key

# Resend Email
RESEND_API_KEY=re_your_api_key
RESEND_FROM_EMAIL=noreply@yourdomain.com

# AI Services (Optional)
GEMINI_API_KEY=your_gemini_key
GROQ_API_KEY=your_groq_key
```

## 11. Key Implementation Details

### Server Actions (80+ functions):
- All mutations use Next.js Server Actions
- Automatic revalidation with `revalidatePath()`
- Error handling and logging
- Type-safe with TypeScript

### Helper Functions:
Located in `src/lib/helpers.ts`:
- `getRoleName()` - Convert role number to name
- `getDurationMs()` - Convert duration to milliseconds
- `isBusinessDay()` - Check if date is weekday
- `addBusinessTime()` - Add time excluding weekends
- `calculateDelay()` - Calculate delay between times

### Data Flow:
1. User action triggers Server Action
2. Server Action updates Supabase
3. Automatic deadline recalculation
4. Email notifications sent
5. UI revalidated and updated

## 12. Deployment Checklist

### Database Setup:
1. Run `docs/supabase_schema_enhanced.sql` in Supabase SQL Editor
2. Verify all 11 tables created
3. Check RLS policies enabled
4. Create first admin user in Supabase Auth

### Email Configuration:
1. Create Resend account
2. Verify domain or use test domain
3. Get API key
4. Add to `.env.local`
5. Test email sending

### Environment Setup:
1. Copy `.env.example` to `.env.local`
2. Fill in all required variables
3. Verify Supabase connection
4. Test authentication

### Build & Deploy:
1. Run `npm install`
2. Run `npm run build` (verify no errors)
3. Deploy to Vercel or similar
4. Set environment variables in hosting platform
5. Test all features in production

## 13. Common Tasks

### Add New User:
1. Login as Admin
2. Go to Users page
3. Fill in email, name, password, role
4. Click Create User

### Configure Workflow Times:
1. Go to Settings page
2. Adjust time values for each stage
3. Click Save
4. System recalculates all vehicle deadlines

### Add Email Recipient:
1. Go to Emails page
2. Click Add Recipient
3. Enter email, name, role
4. Recipient receives stage-specific emails

### Track Vehicle:
1. Go to Workshop page
2. Click Add Vehicle
3. Fill in vehicle details
4. Vehicle appears in Pipeline
5. Progress through stages using action buttons

## 14. Troubleshooting

### Build Errors:
- Check all imports are correct
- Verify helper functions in `src/lib/helpers.ts`
- Ensure no duplicate function exports

### Email Not Sending:
- Verify Resend API key
- Check domain verification
- Review email logs in database
- Test with Resend dashboard

### Authentication Issues:
- Check Supabase URL and keys
- Verify RLS policies
- Check user exists in credentials table

### Delay Calculations Wrong:
- Verify workflow settings
- Check previous stage completion time
- Review business day logic
- Check timezone settings

## 15. Future Enhancements

### Planned Features:
- [ ] Mobile app (React Native)
- [x] Real-time notifications (Supabase Realtime)
- [ ] Advanced reporting (PDF exports)
- [ ] Customer portal
- [ ] Inventory management
- [ ] Parts tracking
- [ ] Automated SMS notifications
- [ ] Calendar integration
- [ ] Photo gallery for vehicles
- [ ] QR code scanning

### AI Enhancements:
- [ ] Predictive delay detection
- [ ] Automated scheduling
- [ ] Smart prioritization
- [ ] Natural language reporting
- [ ] Voice commands

## 16. Support & Documentation

### Additional Documentation:
- `FINAL_IMPLEMENTATION_SUMMARY.md` - Complete feature list
- `MIGRATION_GAP_ANALYSIS.md` - AppScript to Next.js comparison
- `RESEND_SETUP.md` - Email configuration guide
- `AGENTS.md` - AI agent guidelines
- `CLAUDE.md` - Claude-specific instructions

### Key Contacts:
- **Project**: AM Ford Dealership
- **Tech Stack**: Next.js 16, Supabase, Resend
- **Status**: Production Ready

## 17. Recent Modernization & Restoration (May 2026)

### UI/UX Restoration:
- **High-Fidelity "Old Design"**: Restored the premium horizontal dashboard layout featuring large icon containers and high-contrast typography exactly matching original specifications.
- **Operational Timer Alerts**: Integrated real-time delay tracking with visual RED alerts for units exceeding stage-specific deadlines.
- **Skeleton Loaders**: Implemented system-wide high-fidelity loading states for a premium user experience during data synchronization.

### Operational Governance:
- **Automated Deadlines**: Fixed intake logic to automatically calculate and save planned deadlines the moment a vehicle is added, ensuring timers start immediately.
- **Credential-Based Notifications**: Decommissioned manual "Email Governance" in favor of automated, role-aware routing derived directly from the `credentials` table.
- **Workflow Cleanup**: Standardized vehicle removal to a permanent delete for administrators, resolving schema conflicts and simplifying the audit trail.

### Real-Time Team Communication (May 15, 2026):
- **Live Notification Hub**: Implemented a persistent, real-time alert system using Supabase Channels to broadcast remark updates instantly across all active sessions.
- **Remark Command Center**: Developed a high-fidelity split-screen modal for side-by-side history review and response broadcasting, featuring smart scroll synchronization.
- **Deep-Link Infrastructure**: Integrated notification payloads with the UI to allow instant "Click-to-Respond" navigation directly to vehicle remarks.
- **Intelligent Filtering**: Implemented client-side and server-side logic to filter out self-generated notifications, maintaining a clean workspace for active users.

---

**Last Updated**: 2026-05-15
**Version**: 2.1.0
**Build Status**: ✅ Passing
**Deployment**: Production Optimized
