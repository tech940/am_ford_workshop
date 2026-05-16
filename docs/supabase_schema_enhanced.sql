-- AM FORD ENHANCED WORKFLOW SCHEMA
-- Full Supabase implementation - NO Google Sheets dependencies
-- All data stored in PostgreSQL database

-- ============================================================================
-- DROP EXISTING TABLES (Clean slate)
-- ============================================================================

-- Drop views first
DROP VIEW IF EXISTS active_vehicles_with_delays CASCADE;

-- Drop tables in reverse order of dependencies
DROP TABLE IF EXISTS ai_query_logs CASCADE;
DROP TABLE IF EXISTS automation_logs CASCADE;
DROP TABLE IF EXISTS email_logs CASCADE;
DROP TABLE IF EXISTS user_sessions CASCADE;
DROP TABLE IF EXISTS vehicle_documents CASCADE;
DROP TABLE IF EXISTS vehicle_services CASCADE;
DROP TABLE IF EXISTS workflow_settings CASCADE;
DROP TABLE IF EXISTS email_recipients CASCADE;
DROP TABLE IF EXISTS remarks_log CASCADE;
DROP TABLE IF EXISTS vehicles CASCADE;
DROP TABLE IF EXISTS credentials CASCADE;

-- Drop functions
DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;
DROP FUNCTION IF EXISTS handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS calculate_business_days(TIMESTAMP, TIMESTAMP) CASCADE;
DROP FUNCTION IF EXISTS add_business_time(TIMESTAMP, BIGINT) CASCADE;

-- ============================================================================
-- CREATE TABLES
-- ============================================================================

-- 1. Credentials table (User authentication and roles)
CREATE TABLE IF NOT EXISTS credentials (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  name TEXT,
  email TEXT UNIQUE,
  status TEXT DEFAULT 'Inactive',
  role INTEGER DEFAULT 3, -- 0=Admin, 1=Sales, 2=Service, 3=Detailer
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  joined TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Master Sheet / Vehicles table
CREATE TABLE IF NOT EXISTS vehicles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  unique_id SERIAL,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  stock TEXT,
  model TEXT,
  year TEXT,
  make TEXT,
  source TEXT,
  mileage TEXT,
  fresh_trade_picture_uploaded_2_3_exterior_pictures TEXT,
  sales_person_name TEXT,
  hand_over_to_service TEXT,
  comments TEXT,
  priority INTEGER DEFAULT 9999,
  
  -- Additional fields from AppScript
  ro_number TEXT,
  key_tag TEXT,
  vehicle_display TEXT,

  -- SLA / Workflow Columns
  ro_open_ahmer_planned TIMESTAMP WITH TIME ZONE,
  ro_open_ahmer_actual TIMESTAMP WITH TIME ZONE,
  approval_sent_planned TIMESTAMP WITH TIME ZONE,
  approval_sent_actual TIMESTAMP WITH TIME ZONE,
  approval_completed_planned TIMESTAMP WITH TIME ZONE,
  approval_completed_actual TIMESTAMP WITH TIME ZONE,
  work_completed_planned TIMESTAMP WITH TIME ZONE,
  work_completed_actual TIMESTAMP WITH TIME ZONE,
  detail_received_planned TIMESTAMP WITH TIME ZONE,
  detail_received_actual TIMESTAMP WITH TIME ZONE,
  detail_completed_planned TIMESTAMP WITH TIME ZONE,
  detail_completed_actual TIMESTAMP WITH TIME ZONE,
  detail_inspection_planned TIMESTAMP WITH TIME ZONE,
  detail_inspection_actual TIMESTAMP WITH TIME ZONE,
  parked_on_lot_planned TIMESTAMP WITH TIME ZONE,
  parked_on_lot_actual TIMESTAMP WITH TIME ZONE,

  -- Detailing time tracking
  detail_start_time TIMESTAMP WITH TIME ZONE,
  detail_pause_time TIMESTAMP WITH TIME ZONE,
  detail_resume_time TIMESTAMP WITH TIME ZONE,

  -- Responsible / 'By' Columns
  ro_open_by TEXT,
  approval_sent_by TEXT,
  approval_completed_by TEXT,
  work_completed_by TEXT,
  detail_received_by TEXT,
  detail_completed_by TEXT,
  detail_inspection_by TEXT,
  parked_on_lot_by TEXT,

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Service Data Persistence
  service_pdf_url TEXT,
  services_json TEXT -- JSON array of service items
);

-- 3. Remarks Log table
CREATE TABLE IF NOT EXISTS remarks_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  vehicle_id UUID REFERENCES vehicles(id) ON DELETE CASCADE,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  remark TEXT NOT NULL,
  user_name TEXT NOT NULL,
  user_email TEXT,
  stage TEXT
);

-- 4. Email Recipients table
CREATE TABLE IF NOT EXISTS email_recipients (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT,
  role INTEGER NOT NULL, -- 0=All, 1=Detailer, 2=Manager, 3=Admin
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(email, role)
);

-- ============================================================================
-- NEW TABLES FOR ENHANCED FEATURES
-- ============================================================================

-- 5. Workflow Settings table (SLA configuration)
CREATE TABLE IF NOT EXISTS workflow_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  stage_name TEXT UNIQUE NOT NULL,
  duration_value INTEGER NOT NULL,
  duration_unit TEXT NOT NULL, -- 'minutes', 'hours', 'days', 'weeks', 'months', 'years'
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default workflow settings
INSERT INTO workflow_settings (stage_name, duration_value, duration_unit, description) VALUES
  ('ro_open_ahmer', 1, 'minutes', 'Time to open RO after intake'),
  ('approval_sent', 24, 'hours', 'Time to send approval after RO open'),
  ('approval_completed', 45, 'minutes', 'Time to finalize approval'),
  ('work_completed', 24, 'hours', 'Time to complete work'),
  ('detail_received', 1, 'hours', 'Time to receive for detailing'),
  ('detail_completed', 48, 'hours', 'Time to complete detailing'),
  ('detail_inspection', 15, 'minutes', 'Time for detail inspection'),
  ('parked_on_lot', 15, 'minutes', 'Time to park on lot')
ON CONFLICT (stage_name) DO NOTHING;

-- 6. Vehicle Services table (Service line items)
CREATE TABLE IF NOT EXISTS vehicle_services (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  vehicle_id UUID REFERENCES vehicles(id) ON DELETE CASCADE,
  service_code TEXT,
  service_description TEXT NOT NULL,
  service_cost DECIMAL(10, 2),
  payment_status TEXT DEFAULT 'pending', -- 'pending', 'approved', 'rejected', 'paid'
  approval_status TEXT DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
  row_index INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Vehicle Documents table
CREATE TABLE IF NOT EXISTS vehicle_documents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  vehicle_id UUID REFERENCES vehicles(id) ON DELETE CASCADE,
  document_type TEXT NOT NULL, -- 'repair_order', 'invoice', 'photo', 'other'
  document_url TEXT NOT NULL,
  file_name TEXT,
  file_size INTEGER,
  mime_type TEXT,
  uploaded_by TEXT,
  uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  notes TEXT
);

-- 8. User Sessions table (for OTP and session management)
CREATE TABLE IF NOT EXISTS user_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL,
  otp_code TEXT,
  otp_expires_at TIMESTAMP WITH TIME ZONE,
  session_token TEXT,
  session_expires_at TIMESTAMP WITH TIME ZONE,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 9. Email Logs table (Track sent emails)
CREATE TABLE IF NOT EXISTS email_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  vehicle_id UUID REFERENCES vehicles(id) ON DELETE SET NULL,
  recipient_email TEXT NOT NULL,
  recipient_name TEXT,
  subject TEXT NOT NULL,
  body TEXT,
  email_type TEXT, -- 'stage_completion', 'alert', 'notification'
  stage_name TEXT,
  status TEXT DEFAULT 'sent', -- 'sent', 'failed', 'pending'
  error_message TEXT,
  sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 10. System Automation Logs table
CREATE TABLE IF NOT EXISTS automation_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  vehicle_id UUID REFERENCES vehicles(id) ON DELETE SET NULL,
  automation_type TEXT NOT NULL, -- 'stage_progression', 'sla_breach', 'notification'
  action_taken TEXT NOT NULL,
  status TEXT DEFAULT 'success', -- 'success', 'failed', 'skipped'
  error_message TEXT,
  executed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 11. AI Query Logs table
CREATE TABLE IF NOT EXISTS ai_query_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES credentials(id) ON DELETE SET NULL,
  query_text TEXT NOT NULL,
  response_text TEXT,
  query_type TEXT, -- 'bottleneck', 'insight', 'general'
  tokens_used INTEGER,
  response_time_ms INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_vehicles_stock ON vehicles(stock);
CREATE INDEX IF NOT EXISTS idx_vehicles_priority ON vehicles(priority);
CREATE INDEX IF NOT EXISTS idx_vehicles_created_at ON vehicles(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_remarks_vehicle_id ON remarks_log(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_remarks_timestamp ON remarks_log(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_services_vehicle_id ON vehicle_services(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_documents_vehicle_id ON vehicle_documents(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_email_logs_vehicle_id ON email_logs(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_email_logs_sent_at ON email_logs(sent_at DESC);
CREATE INDEX IF NOT EXISTS idx_automation_logs_vehicle_id ON automation_logs(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_email ON user_sessions(email);
CREATE INDEX IF NOT EXISTS idx_email_recipients_role ON email_recipients(role);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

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
-- RLS POLICIES
-- ============================================================================

-- Allow authenticated users to read all data
CREATE POLICY "Allow authenticated read access to vehicles" ON vehicles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated write access to vehicles" ON vehicles FOR ALL TO authenticated USING (true);

CREATE POLICY "Allow authenticated access to credentials" ON credentials FOR ALL TO authenticated USING (true);
CREATE POLICY "Allow authenticated access to remarks_log" ON remarks_log FOR ALL TO authenticated USING (true);
CREATE POLICY "Allow authenticated access to email_recipients" ON email_recipients FOR ALL TO authenticated USING (true);
CREATE POLICY "Allow authenticated access to workflow_settings" ON workflow_settings FOR ALL TO authenticated USING (true);
CREATE POLICY "Allow authenticated access to vehicle_services" ON vehicle_services FOR ALL TO authenticated USING (true);
CREATE POLICY "Allow authenticated access to vehicle_documents" ON vehicle_documents FOR ALL TO authenticated USING (true);
CREATE POLICY "Allow authenticated access to email_logs" ON email_logs FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated access to automation_logs" ON automation_logs FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated access to ai_query_logs" ON ai_query_logs FOR ALL TO authenticated USING (true);

-- User sessions - users can only see their own
CREATE POLICY "Users can manage their own sessions" ON user_sessions FOR ALL TO authenticated 
  USING (email = auth.jwt()->>'email');

-- ============================================================================
-- FUNCTIONS AND TRIGGERS
-- ============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger to relevant tables
CREATE TRIGGER update_vehicles_updated_at BEFORE UPDATE ON vehicles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_email_recipients_updated_at BEFORE UPDATE ON email_recipients
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_workflow_settings_updated_at BEFORE UPDATE ON workflow_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_vehicle_services_updated_at BEFORE UPDATE ON vehicle_services
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to handle new user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.credentials (id, name, email, role, status)
  VALUES (
    new.id, 
    COALESCE(new.raw_user_meta_data->>'full_name', new.email), 
    new.email, 
    0,
    'Active'
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new user creation
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- UTILITY FUNCTIONS
-- ============================================================================

-- Function to calculate business days between two dates
CREATE OR REPLACE FUNCTION calculate_business_days(start_date TIMESTAMP, end_date TIMESTAMP)
RETURNS INTEGER AS $$
DECLARE
  days INTEGER := 0;
  curr_date DATE := start_date::DATE;
BEGIN
  WHILE curr_date <= end_date::DATE LOOP
    IF EXTRACT(DOW FROM curr_date) NOT IN (0, 6) THEN -- Not Sunday or Saturday
      days := days + 1;
    END IF;
    curr_date := curr_date + INTERVAL '1 day';
  END LOOP;
  RETURN days;
END;
$$ LANGUAGE plpgsql;

-- Function to add business time to a date
CREATE OR REPLACE FUNCTION add_business_time(start_date TIMESTAMP, duration_ms BIGINT)
RETURNS TIMESTAMP AS $$
DECLARE
  result_date TIMESTAMP := start_date;
  remaining_ms BIGINT := duration_ms;
  day_end TIMESTAMP;
  ms_to_day_end BIGINT;
BEGIN
  -- Skip to next business day if starting on weekend
  WHILE EXTRACT(DOW FROM result_date) IN (0, 6) LOOP
    result_date := result_date + INTERVAL '1 day';
  END LOOP;

  WHILE remaining_ms > 0 LOOP
    day_end := DATE_TRUNC('day', result_date) + INTERVAL '1 day' - INTERVAL '1 millisecond';
    ms_to_day_end := EXTRACT(EPOCH FROM (day_end - result_date)) * 1000;
    
    IF remaining_ms <= ms_to_day_end THEN
      result_date := result_date + (remaining_ms || ' milliseconds')::INTERVAL;
      remaining_ms := 0;
    ELSE
      remaining_ms := remaining_ms - ms_to_day_end - 1;
      result_date := DATE_TRUNC('day', result_date) + INTERVAL '1 day';
      
      -- Skip weekends
      WHILE EXTRACT(DOW FROM result_date) IN (0, 6) LOOP
        result_date := result_date + INTERVAL '1 day';
      END LOOP;
    END IF;
  END LOOP;
  
  RETURN result_date;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- VIEWS FOR COMMON QUERIES
-- ============================================================================

-- View for active vehicles with delay calculations
CREATE OR REPLACE VIEW active_vehicles_with_delays AS
SELECT
  v.id,
  v.unique_id,
  v.timestamp,
  v.stock,
  v.model,
  v.year,
  v.make,
  v.source,
  v.mileage,
  v.fresh_trade_picture_uploaded_2_3_exterior_pictures,
  v.sales_person_name,
  v.hand_over_to_service,
  v.comments,
  v.priority,
  v.ro_number,
  v.key_tag,
  v.vehicle_display,
  v.ro_open_ahmer_planned,
  v.ro_open_ahmer_actual,
  v.approval_sent_planned,
  v.approval_sent_actual,
  v.approval_completed_planned,
  v.approval_completed_actual,
  v.work_completed_planned,
  v.work_completed_actual,
  v.detail_received_planned,
  v.detail_received_actual,
  v.detail_completed_planned,
  v.detail_completed_actual,
  v.detail_inspection_planned,
  v.detail_inspection_actual,
  v.parked_on_lot_planned,
  v.parked_on_lot_actual,
  v.detail_start_time,
  v.detail_pause_time,
  v.detail_resume_time,
  v.ro_open_by,
  v.approval_sent_by,
  v.approval_completed_by,
  v.work_completed_by,
  v.detail_received_by,
  v.detail_completed_by,
  v.detail_inspection_by,
  v.parked_on_lot_by,
  v.created_at,
  v.updated_at,
  CASE
    WHEN v.parked_on_lot_actual IS NOT NULL THEN 'Completed'
    WHEN v.detail_inspection_actual IS NOT NULL THEN 'Detail Inspection'
    WHEN v.detail_completed_actual IS NOT NULL THEN 'Detail Completed'
    WHEN v.detail_received_actual IS NOT NULL THEN 'Detailing'
    WHEN v.work_completed_actual IS NOT NULL THEN 'Work Completed'
    WHEN v.approval_completed_actual IS NOT NULL THEN 'Approval Completed'
    WHEN v.approval_sent_actual IS NOT NULL THEN 'Approval Sent'
    WHEN v.ro_open_ahmer_actual IS NOT NULL THEN 'RO Open'
    ELSE 'Pending'
  END AS current_stage,
  CASE
    WHEN v.parked_on_lot_actual IS NULL AND v.parked_on_lot_planned < NOW() THEN
      EXTRACT(EPOCH FROM (NOW() - v.parked_on_lot_planned)) / 3600
    ELSE 0
  END AS hours_delayed
FROM vehicles v
WHERE v.parked_on_lot_actual IS NULL;

-- ============================================================================
-- SAMPLE DATA (Optional - for testing)
-- ============================================================================

-- Insert sample email recipients
INSERT INTO email_recipients (email, name, role, is_active) VALUES
  ('admin@amford.com', 'Admin User', 0, true),
  ('sales@amford.com', 'Sales User', 1, true),
  ('service@amford.com', 'Service User', 2, true),
  ('detailer@amford.com', 'Detailer User', 3, true)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- GRANTS (if needed for specific roles)
-- ============================================================================

-- Grant usage on sequences
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon;

-- Made with Bob
