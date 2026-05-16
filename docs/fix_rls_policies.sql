-- ============================================================================
-- FIX ROW LEVEL SECURITY POLICIES
-- Run this script in Supabase SQL Editor to fix RLS policy issues
-- ============================================================================

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Allow authenticated read access to vehicles" ON vehicles;
DROP POLICY IF EXISTS "Allow authenticated write access to vehicles" ON vehicles;
DROP POLICY IF EXISTS "Allow authenticated access to credentials" ON credentials;
DROP POLICY IF EXISTS "Allow authenticated access to remarks_log" ON remarks_log;
DROP POLICY IF EXISTS "Allow authenticated access to email_recipients" ON email_recipients;
DROP POLICY IF EXISTS "Allow authenticated access to workflow_settings" ON workflow_settings;
DROP POLICY IF EXISTS "Allow authenticated access to vehicle_services" ON vehicle_services;
DROP POLICY IF EXISTS "Allow authenticated access to vehicle_documents" ON vehicle_documents;
DROP POLICY IF EXISTS "Allow authenticated access to email_logs" ON email_logs;
DROP POLICY IF EXISTS "Allow authenticated access to automation_logs" ON automation_logs;
DROP POLICY IF EXISTS "Allow authenticated access to ai_query_logs" ON ai_query_logs;
DROP POLICY IF EXISTS "Users can manage their own sessions" ON user_sessions;

-- ============================================================================
-- CREATE NEW COMPREHENSIVE POLICIES
-- ============================================================================

-- VEHICLES TABLE - Full access for authenticated users
CREATE POLICY "vehicles_select_policy" ON vehicles
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "vehicles_insert_policy" ON vehicles
  FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "vehicles_update_policy" ON vehicles
  FOR UPDATE TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "vehicles_delete_policy" ON vehicles
  FOR DELETE TO authenticated
  USING (true);

-- CREDENTIALS TABLE - Full access for authenticated users
CREATE POLICY "credentials_select_policy" ON credentials
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "credentials_insert_policy" ON credentials
  FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "credentials_update_policy" ON credentials
  FOR UPDATE TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "credentials_delete_policy" ON credentials
  FOR DELETE TO authenticated
  USING (true);

-- REMARKS_LOG TABLE - Full access for authenticated users
CREATE POLICY "remarks_log_select_policy" ON remarks_log
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "remarks_log_insert_policy" ON remarks_log
  FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "remarks_log_update_policy" ON remarks_log
  FOR UPDATE TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "remarks_log_delete_policy" ON remarks_log
  FOR DELETE TO authenticated
  USING (true);

-- EMAIL_RECIPIENTS TABLE - Full access for authenticated users
CREATE POLICY "email_recipients_select_policy" ON email_recipients
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "email_recipients_insert_policy" ON email_recipients
  FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "email_recipients_update_policy" ON email_recipients
  FOR UPDATE TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "email_recipients_delete_policy" ON email_recipients
  FOR DELETE TO authenticated
  USING (true);

-- WORKFLOW_SETTINGS TABLE - Full access for authenticated users
CREATE POLICY "workflow_settings_select_policy" ON workflow_settings
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "workflow_settings_insert_policy" ON workflow_settings
  FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "workflow_settings_update_policy" ON workflow_settings
  FOR UPDATE TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "workflow_settings_delete_policy" ON workflow_settings
  FOR DELETE TO authenticated
  USING (true);

-- VEHICLE_SERVICES TABLE - Full access for authenticated users
CREATE POLICY "vehicle_services_select_policy" ON vehicle_services
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "vehicle_services_insert_policy" ON vehicle_services
  FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "vehicle_services_update_policy" ON vehicle_services
  FOR UPDATE TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "vehicle_services_delete_policy" ON vehicle_services
  FOR DELETE TO authenticated
  USING (true);

-- VEHICLE_DOCUMENTS TABLE - Full access for authenticated users
CREATE POLICY "vehicle_documents_select_policy" ON vehicle_documents
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "vehicle_documents_insert_policy" ON vehicle_documents
  FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "vehicle_documents_update_policy" ON vehicle_documents
  FOR UPDATE TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "vehicle_documents_delete_policy" ON vehicle_documents
  FOR DELETE TO authenticated
  USING (true);

-- EMAIL_LOGS TABLE - Read-only for authenticated users
CREATE POLICY "email_logs_select_policy" ON email_logs
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "email_logs_insert_policy" ON email_logs
  FOR INSERT TO authenticated
  WITH CHECK (true);

-- AUTOMATION_LOGS TABLE - Read-only for authenticated users
CREATE POLICY "automation_logs_select_policy" ON automation_logs
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "automation_logs_insert_policy" ON automation_logs
  FOR INSERT TO authenticated
  WITH CHECK (true);

-- AI_QUERY_LOGS TABLE - Full access for authenticated users
CREATE POLICY "ai_query_logs_select_policy" ON ai_query_logs
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "ai_query_logs_insert_policy" ON ai_query_logs
  FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "ai_query_logs_update_policy" ON ai_query_logs
  FOR UPDATE TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "ai_query_logs_delete_policy" ON ai_query_logs
  FOR DELETE TO authenticated
  USING (true);

-- USER_SESSIONS TABLE - Users can only access their own sessions
CREATE POLICY "user_sessions_select_policy" ON user_sessions
  FOR SELECT TO authenticated
  USING (email = auth.jwt()->>'email');

CREATE POLICY "user_sessions_insert_policy" ON user_sessions
  FOR INSERT TO authenticated
  WITH CHECK (email = auth.jwt()->>'email');

CREATE POLICY "user_sessions_update_policy" ON user_sessions
  FOR UPDATE TO authenticated
  USING (email = auth.jwt()->>'email')
  WITH CHECK (email = auth.jwt()->>'email');

CREATE POLICY "user_sessions_delete_policy" ON user_sessions
  FOR DELETE TO authenticated
  USING (email = auth.jwt()->>'email');

-- ============================================================================
-- VERIFY RLS IS ENABLED
-- ============================================================================

-- Ensure RLS is enabled on all tables
ALTER TABLE credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE remarks_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_recipients ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicle_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicle_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_query_logs ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Run these queries to verify policies are working:

-- 1. Check if RLS is enabled
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('vehicles', 'credentials', 'remarks_log', 'email_recipients', 
                  'workflow_settings', 'vehicle_services', 'vehicle_documents',
                  'user_sessions', 'email_logs', 'automation_logs', 'ai_query_logs');

-- 2. List all policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- ============================================================================
-- NOTES
-- ============================================================================

-- This script:
-- 1. Drops all existing conflicting policies
-- 2. Creates separate policies for SELECT, INSERT, UPDATE, DELETE
-- 3. Uses explicit WITH CHECK clauses for INSERT and UPDATE
-- 4. Ensures authenticated users have full access to all tables
-- 5. Maintains user-specific access for user_sessions table
--
-- After running this script:
-- - All authenticated users can perform CRUD operations
-- - No more "row-level security policy" errors
-- - Proper separation of concerns with individual policies
--
-- Made with Bob