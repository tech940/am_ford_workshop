# AM Ford Migration Gap Analysis: AppScript → Next.js

## Executive Summary
This document identifies missing features, functionality gaps, and areas requiring implementation as we migrate from Google Apps Script to Next.js + Supabase.

---

## 1. AUTHENTICATION & USER MANAGEMENT

### ✅ Implemented in Next.js
- Basic Supabase auth structure
- User profiles table schema

### ❌ Missing from Next.js (Present in AppScript)
1. **OTP-based Signup System** (`sendSignupOtp`, `verifyAndRegister`)
   - Email-based OTP verification
   - New user registration flow
   - OTP validation logic

2. **Login System** (`processLogin`)
   - Credential validation against Google Sheets
   - Session management
   - Role-based access control

3. **User Status Management** (`updateUserStatus`)
   - Enable/disable user accounts
   - Active/inactive status tracking

4. **User Role Management** (`updateUserRole`)
   - Change user roles (Admin, Detailer, Manager)
   - Role-based permissions

5. **Get All Users** (`getAllUsers`)
   - List all registered users
   - User management interface data

---

## 2. EMAIL NOTIFICATION SYSTEM

### ✅ Implemented in Next.js
- Email recipients table in schema

### ❌ Missing from Next.js (Present in AppScript)
1. **Role-Based Email Notifications** (`sendRoleBasedEmail`)
   - Automated email alerts for stage completions
   - Role-specific recipient filtering
   - HTML email templates
   - Email delivery tracking

2. **Email Settings Management** (`getEmailSettings`)
   - Fetch email recipients by role
   - Active/inactive status per recipient

3. **Email Status Toggle** (`updateEmailStatus`)
   - Enable/disable email notifications per recipient

4. **Add Email Recipient** (`addEmailRecipient`)
   - Add new notification recipients

5. **Delete Email Recipient** (`deleteEmailRecipient`)
   - Remove notification recipients

---

## 3. WORKFLOW SETTINGS & SLA MANAGEMENT

### ✅ Implemented in Next.js
- Settings page exists (placeholder)

### ❌ Missing from Next.js (Present in AppScript)
1. **Workflow Settings CRUD** (`getWorkflowSettings`, `updateWorkflowSettings`)
   - Configure target time limits for each stage
   - Support for multiple time units (minutes, hours, days, weeks, months, years)
   - Dynamic SLA configuration

2. **Deadline Recalculation** (`recalculateMasterDeadlines`)
   - Bulk recalculate all vehicle deadlines
   - Apply new SLA settings to existing vehicles
   - Business day calculations

3. **Business Day Logic** (`isBusinessDay`, `addBusinessTime`)
   - Weekend exclusion in SLA calculations
   - Working hours consideration
   - Holiday calendar support

---

## 4. VEHICLE SERVICES & DOCUMENTS

### ✅ Implemented in Next.js
- Basic vehicle data structure

### ❌ Missing from Next.js (Present in AppScript)
1. **Service Line Items** (`getVehicleServices`)
   - Fetch detailed service breakdown per vehicle
   - Service codes, descriptions, costs
   - Payment status tracking
   - Service approval workflow

2. **Document Management** (`getVehicleDocuments`)
   - Upload/fetch vehicle documents
   - Document type categorization
   - Timestamp tracking
   - Document URL storage

3. **PDF Service Extraction** (`extractServicesFromPdf`)
   - AI-powered PDF parsing
   - Automatic service extraction from repair orders
   - OCR integration

4. **Raw Text Service Extraction** (`extractServicesFromRawText`)
   - Parse service details from text input
   - Structured data extraction

---

## 5. REMARKS & LOGGING SYSTEM

### ✅ Implemented in Next.js
- Basic comments field in vehicle table
- `addVehicleRemark` function exists

### ❌ Missing from Next.js (Present in AppScript)
1. **Remarks Log Sheet** (Separate table)
   - Dedicated remarks logging table
   - Historical audit trail
   - User attribution per remark
   - Timestamp tracking

2. **Get Vehicle Remarks** (`getVehicleRemarks`)
   - Fetch all remarks for a vehicle
   - Sorted by timestamp
   - User information included

---

## 6. PRIORITY MANAGEMENT

### ✅ Implemented in Next.js
- None

### ❌ Missing from Next.js (Present in AppScript)
1. **Vehicle Priority Ordering** (`updateVehiclePriorities`)
   - Drag-and-drop priority reordering
   - Custom priority sequence
   - Priority-based queue management

---

## 7. ANALYTICS & INSIGHTS

### ✅ Implemented in Next.js
- Analytics page (placeholder)
- Basic dashboard stats

### ❌ Missing from Next.js (Present in AppScript)
1. **Detailed Delay Analytics** (`getDetailedDelayAnalytics`)
   - Stage-by-stage delay breakdown
   - Planned vs actual time comparison
   - Delay duration calculations
   - Completion status tracking

2. **Dashboard Statistics** (`getDashboardStats`)
   - Total vehicles count
   - Pending/completed/delayed counts
   - Recent activity tracking
   - Bottleneck identification

3. **Delay Calculation Logic** (`calculateDelay`)
   - Precise delay calculations
   - Business hours consideration
   - Multiple time unit support

---

## 8. AI ASSISTANT FEATURES

### ✅ Implemented in Next.js
- AI page exists (placeholder)

### ❌ Missing from Next.js (Present in AppScript)
1. **AI Query Handler** (`handleAIAssistantQuery`)
   - Natural language query processing
   - Vehicle data analysis
   - Intelligent insights generation

2. **AI API Integration** (`callAI`)
   - Google AI/Gemini integration
   - Prompt engineering
   - Response parsing

3. **Bottleneck Detection** (`getBottleneckData`)
   - Automated bottleneck identification
   - Stage-specific analysis

4. **Pipeline AI Insights** (`getPipelineAIInsight`)
   - AI-powered pipeline recommendations
   - Predictive analytics

---

## 9. AUTOMATION & TRIGGERS

### ✅ Implemented in Next.js
- None

### ❌ Missing from Next.js (Present in AppScript)
1. **Automated Stage Progression** (`runAutomation`)
   - Time-based automatic stage updates
   - SLA breach detection
   - Automated notifications

2. **Trigger Setup** (`setupAutomationTrigger`)
   - Scheduled automation execution
   - Time-driven triggers

---

## 10. STAGE COMPLETION WORKFLOWS

### ✅ Implemented in Next.js
- Modal components for each stage
- Basic stage update functions

### ❌ Partially Implemented - Missing Features:
1. **RO Open** (`completeRoOpen`)
   - ✅ Basic completion
   - ❌ Next milestone calculation
   - ❌ Automated email notifications

2. **Approval Sent** (`completeApprovalSent`)
   - ✅ Basic completion
   - ❌ Service line items integration
   - ❌ Email notifications to managers
   - ❌ Document attachment support

3. **Approval Completed** (`completeApprovalCompleted`)
   - ✅ Basic completion
   - ❌ Service approval status tracking
   - ❌ Cost calculations
   - ❌ Payment status updates

4. **Work Done** (`completeWorkDone`)
   - ✅ Basic completion
   - ❌ Work completion verification
   - ❌ Quality checks

5. **Detail Stages** (`completeDetailRec`, `completeDetailComp`, `completeDetailIns`)
   - ✅ Basic completion
   - ❌ Detailer assignment
   - ❌ Time tracking (start/pause/resume)
   - ❌ Quality inspection workflow

6. **Lot Parking** (`completeParkedOnLot`)
   - ✅ Basic completion
   - ❌ Final inspection checklist
   - ❌ Lot location tracking

---

## 11. UTILITY FUNCTIONS

### ❌ Missing from Next.js (Present in AppScript)
1. **Duration Calculations** (`getDurationMs`)
   - Convert time units to milliseconds
   - Support for minutes, hours, days, weeks, months, years

2. **Date Parsing** (`parseDate`)
   - Flexible date format parsing
   - Multiple format support

3. **Column Finding** (`findColumn`)
   - Dynamic column lookup in sheets
   - Header-based column identification

4. **Approval Status Normalization** (`normalizeApprovalStatus`)
   - Standardize approval status values
   - Handle variations in status text

---

## 12. BMP FORMULAS (bi.js) - LEGACY FEATURES

### Status: Not Applicable to Next.js
The `bi.js` file contains Google Sheets-specific formula helpers that are not needed in Next.js:
- TAT calculations
- ImportRange formulas
- Conditional formatting
- Spreadsheet-specific triggers

**Note:** These features are replaced by database queries and React components in Next.js.

---

## PRIORITY IMPLEMENTATION ROADMAP

### 🔴 CRITICAL (Must Have for MVP)
1. **Authentication System**
   - Login/Signup with OTP
   - Role-based access control
   - User management

2. **Email Notification System**
   - Automated stage completion emails
   - Role-based recipients
   - Email settings management

3. **Workflow Settings**
   - SLA configuration
   - Business day calculations
   - Deadline management

4. **Complete Stage Workflows**
   - Service line items
   - Document management
   - Email triggers

### 🟡 HIGH PRIORITY (Important for Full Feature Parity)
5. **Analytics & Reporting**
   - Detailed delay analytics
   - Dashboard statistics
   - Bottleneck detection

6. **Vehicle Services**
   - Service CRUD operations
   - Cost tracking
   - Approval workflow

7. **Priority Management**
   - Vehicle reordering
   - Queue management

### 🟢 MEDIUM PRIORITY (Enhanced Features)
8. **AI Assistant**
   - Natural language queries
   - Intelligent insights
   - Predictive analytics

9. **Automation**
   - Time-based triggers
   - Automated stage progression
   - SLA breach alerts

10. **Advanced Logging**
    - Dedicated remarks table
    - Audit trail
    - Historical tracking

---

## TECHNICAL RECOMMENDATIONS

### Database Schema Updates Needed
1. Add `email_recipients` table with role-based filtering
2. Add `workflow_settings` table for SLA configuration
3. Add `vehicle_services` table for service line items
4. Add `vehicle_documents` table for document management
5. Add `remarks_log` table for detailed audit trail
6. Add `user_sessions` table for authentication
7. Add priority/order field to vehicles table

### API Endpoints to Create
1. `/api/auth/*` - Authentication endpoints
2. `/api/emails/*` - Email management
3. `/api/settings/*` - Workflow settings
4. `/api/services/*` - Vehicle services CRUD
5. `/api/documents/*` - Document upload/fetch
6. `/api/analytics/*` - Analytics data
7. `/api/ai/*` - AI assistant queries
8. `/api/automation/*` - Automation triggers

### Third-Party Integrations Needed
1. **Email Service** (Resend, SendGrid, or AWS SES)
2. **AI Service** (OpenAI, Google Gemini, or Anthropic)
3. **File Storage** (Supabase Storage or AWS S3)
4. **PDF Processing** (pdf-parse or similar)

---

## CONCLUSION

The Next.js implementation has successfully migrated the **core vehicle tracking workflow** but is missing approximately **60-70% of the advanced features** present in the AppScript version, including:

- Complete authentication system
- Email notification infrastructure
- Workflow settings management
- Service and document management
- Advanced analytics
- AI assistant
- Automation capabilities

**Estimated Development Time:** 4-6 weeks for full feature parity with proper testing.

---

*Document Generated: 2026-05-14*
*Version: 1.0*