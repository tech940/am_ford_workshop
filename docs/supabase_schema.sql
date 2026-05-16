-- AM FORD WORKFLOW SCHEMA (Mapping exactly to legacy Sheets)

-- 1. Credentials table (mapped to 'Credentials' sheet)
CREATE TABLE credentials (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  name TEXT,
  email TEXT UNIQUE,
  status TEXT DEFAULT 'Inactive',
  role INTEGER DEFAULT 0,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  joined TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Master Sheet table (mapped to 'Master Sheet')
CREATE TABLE master_sheet (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  unique_id SERIAL, -- Auto-incrementing ID like in the sheet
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

  -- SLA / Workflow Columns (Matching Sheet naming exactly)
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
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Remarks Log table (mapped to 'Remarks_Log' sheet)
CREATE TABLE remarks_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  master_id UUID REFERENCES master_sheet(id) ON DELETE CASCADE,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  remark TEXT,
  user_name TEXT,
  stage TEXT
);

-- 4. Emails table (mapped to 'Emails' sheet)
CREATE TABLE emails (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT UNIQUE,
  role INTEGER,
  name TEXT
);

-- Enable Row Level Security (RLS)
ALTER TABLE credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE master_sheet ENABLE ROW LEVEL SECURITY;
ALTER TABLE remarks_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE emails ENABLE ROW LEVEL SECURITY;

-- Basic Policies (Simplified for initial migration)
CREATE POLICY "Allow authenticated access to master_sheet" ON master_sheet FOR ALL TO authenticated USING (true);
CREATE POLICY "Allow authenticated access to credentials" ON credentials FOR ALL TO authenticated USING (true);
CREATE POLICY "Allow authenticated access to remarks_log" ON remarks_log FOR ALL TO authenticated USING (true);
CREATE POLICY "Allow authenticated access to emails" ON emails FOR ALL TO authenticated USING (true);

-- Auth Trigger to sync with credentials table
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.credentials (id, name, email, role)
  VALUES (new.id, new.raw_user_meta_data->>'full_name', new.email, 0);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
