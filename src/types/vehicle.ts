export interface Vehicle {
  id: string;
  unique_id?: number;
  stock?: string;
  year?: number | string;
  make?: string;
  model?: string;
  source?: string;
  vehicle_display?: string;
  comments?: string;
  timestamp?: string;
  ro_number?: string;
  key_tag?: string;
  mileage?: string;
  priority?: number;
  sales_person_name?: string;
  hand_over_to_service?: string;
  fresh_trade_picture_uploaded_2_3_exterior_pictures?: string;
  
  // Planned stage timestamps
  ro_open_ahmer_planned?: string | null;
  approval_sent_planned?: string | null;
  approval_completed_planned?: string | null;
  work_completed_planned?: string | null;
  detail_received_planned?: string | null;
  detail_completed_planned?: string | null;
  detail_inspection_planned?: string | null;
  parked_on_lot_planned?: string | null;

  // Actual stage timestamps
  ro_open_ahmer_actual?: string | null;
  approval_sent_actual?: string | null;
  approval_completed_actual?: string | null;
  work_completed_actual?: string | null;
  detail_received_actual?: string | null;
  detail_completed_actual?: string | null;
  detail_inspection_actual?: string | null;
  parked_on_lot_actual?: string | null;

  // Detailing time tracking
  detail_start_time?: string | null;
  detail_pause_time?: string | null;
  detail_resume_time?: string | null;

  // By keys (who completed each stage)
  intake_by?: string;
  ro_open_by?: string;
  approval_sent_by?: string;
  approval_completed_by?: string;
  work_completed_by?: string;
  detail_received_by?: string;
  detail_completed_by?: string;
  detail_inspection_by?: string;
  parked_on_lot_by?: string;

  created_at?: string;
  updated_at?: string;
  is_active?: boolean;
  
  // New: Service data persistence
  service_pdf_url?: string;
  services_json?: string; // JSON string of ServiceItem[]
}

export interface ServiceItem {
  id?: number | string;
  name?: string;
  code: string;
  description: string;
  cost: string | number;
  payType?: string;
  pay?: string;
  status?: 'pending' | 'approved' | 'declined';
  remarks?: string;
}

export interface EmailAttachment {
  filename: string;
  path: string;
}

export interface VehicleService {
  id: string;
  vehicle_id: string;
  service_code?: string;
  service_description: string;
  service_cost?: number;
  payment_status: 'pending' | 'approved' | 'rejected' | 'paid';
  approval_status: 'pending' | 'approved' | 'rejected';
  row_index?: number;
  created_at?: string;
  updated_at?: string;
}

export interface VehicleDocument {
  id: string;
  vehicle_id: string;
  document_type: 'repair_order' | 'invoice' | 'photo' | 'other';
  document_url: string;
  file_name?: string;
  file_size?: number;
  mime_type?: string;
  uploaded_by?: string;
  uploaded_at?: string;
  notes?: string;
}

export interface Remark {
  id: string;
  vehicle_id: string;
  timestamp: string;
  remark: string;
  user_name: string;
  user_email?: string;
  stage?: string;
}

export interface EmailRecipient {
  id: string;
  email: string;
  name?: string;
  role: number; // 0=Admin, 1=Sales, 2=Service, 3=Detailer, 4=All
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface WorkflowSetting {
  id: string;
  stage_name: string;
  duration_value: number;
  duration_unit: 'minutes' | 'hours' | 'days' | 'weeks' | 'months' | 'years';
  description?: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface UserCredential {
  id: string;
  name?: string;
  email: string;
  status: 'Active' | 'Inactive';
  role: number; // 0=Admin, 1=Sales, 2=Service, 3=Detailer
  timestamp?: string;
  joined?: string;
}

export interface UserSession {
  id: string;
  email: string;
  otp_code?: string;
  otp_expires_at?: string;
  session_token?: string;
  session_expires_at?: string;
  ip_address?: string;
  user_agent?: string;
  created_at?: string;
}

export interface EmailLog {
  id: string;
  vehicle_id?: string;
  recipient_email: string;
  recipient_name?: string;
  subject: string;
  body?: string;
  email_type?: string;
  stage_name?: string;
  status: 'sent' | 'failed' | 'pending';
  error_message?: string;
  sent_at?: string;
}

export interface AIQueryLog {
  id: string;
  user_id?: string;
  query_text: string;
  response_text?: string;
  query_type?: string;
  tokens_used?: number;
  response_time_ms?: number;
  created_at?: string;
}

export interface StageDelay {
  stage: string;
  planned: string | null;
  actual: string | null;
  h: number;
  m: number;
  s: number;
  isDelayed: boolean;
  isOngoing: boolean;
}

export interface VehicleAnalytics {
  vehicle: Partial<Vehicle>;
  delays: StageDelay[];
  isCompleted: boolean;
  status: string;
}

export interface Notification {
  id: string;
  type: 'lifecycle' | 'chat' | 'system';
  title: string;
  message: string;
  vehicle_id?: string;
  user_name?: string;
  created_at: string;
  is_read?: boolean;
}

// Made with Bob
