'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { VehicleService, VehicleDocument } from '@/types/vehicle'
import { requireUser } from '@/lib/auth-guard'

// ============================================================================
// VEHICLE SERVICES ACTIONS
// ============================================================================

/**
 * Get all services for a vehicle
 */
export async function getVehicleServices(vehicleId: string): Promise<{
  services: VehicleService[];
  error?: string;
}> {
  try {
    await requireUser()
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('vehicle_services')
      .select('*')
      .eq('vehicle_id', vehicleId)
      .order('row_index', { ascending: true })

    if (error) {
      return { services: [], error: error.message }
    }

    return { services: data as VehicleService[] }
  } catch (error) {
    console.error('Get vehicle services error:', error)
    return { services: [], error: 'Failed to fetch services' }
  }
}

/**
 * Add a service to a vehicle
 */
export async function addVehicleService(
  vehicleId: string,
  serviceData: Partial<VehicleService>
): Promise<{ success: boolean; message: string; serviceId?: string }> {
  try {
    await requireUser()
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('vehicle_services')
      .insert({
        vehicle_id: vehicleId,
        service_code: serviceData.service_code || '',
        service_description: serviceData.service_description || '',
        service_cost: serviceData.service_cost || 0,
        payment_status: serviceData.payment_status || 'pending',
        approval_status: serviceData.approval_status || 'pending',
        row_index: serviceData.row_index
      })
      .select()
      .single()

    if (error) {
      return { success: false, message: 'Failed to add service' }
    }

    revalidatePath('/dashboard')
    return { 
      success: true, 
      message: 'Service added successfully',
      serviceId: data.id
    }
  } catch (error) {
    console.error('Add vehicle service error:', error)
    return { success: false, message: 'Failed to add service' }
  }
}

/**
 * Update a vehicle service
 */
export async function updateVehicleService(
  serviceId: string,
  updates: Partial<VehicleService>
): Promise<{ success: boolean; message: string }> {
  try {
    await requireUser()
    const supabase = await createClient()

    const { error } = await supabase
      .from('vehicle_services')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', serviceId)

    if (error) {
      return { success: false, message: 'Failed to update service' }
    }

    revalidatePath('/dashboard')
    return { success: true, message: 'Service updated successfully' }
  } catch (error) {
    console.error('Update vehicle service error:', error)
    return { success: false, message: 'Failed to update service' }
  }
}

/**
 * Delete a vehicle service
 */
export async function deleteVehicleService(
  serviceId: string
): Promise<{ success: boolean; message: string }> {
  try {
    await requireUser()
    const supabase = await createClient()

    const { error } = await supabase
      .from('vehicle_services')
      .delete()
      .eq('id', serviceId)

    if (error) {
      return { success: false, message: 'Failed to delete service' }
    }

    revalidatePath('/dashboard')
    return { success: true, message: 'Service deleted successfully' }
  } catch (error) {
    console.error('Delete vehicle service error:', error)
    return { success: false, message: 'Failed to delete service' }
  }
}

/**
 * Bulk add services to a vehicle
 */
export async function bulkAddVehicleServices(
  vehicleId: string,
  services: Partial<VehicleService>[]
): Promise<{ success: boolean; message: string; addedCount: number }> {
  try {
    await requireUser()
    const supabase = await createClient()

    const servicesToInsert = services.map((service, index) => ({
      vehicle_id: vehicleId,
      service_code: service.service_code || '',
      service_description: service.service_description || '',
      service_cost: service.service_cost || 0,
      payment_status: service.payment_status || 'pending',
      approval_status: service.approval_status || 'pending',
      row_index: service.row_index || index
    }))

    const { data, error } = await supabase
      .from('vehicle_services')
      .insert(servicesToInsert)
      .select()

    if (error) {
      return { success: false, message: 'Failed to add services', addedCount: 0 }
    }

    revalidatePath('/dashboard')
    return { 
      success: true, 
      message: `${data.length} service(s) added successfully`,
      addedCount: data.length
    }
  } catch (error) {
    console.error('Bulk add vehicle services error:', error)
    return { success: false, message: 'Failed to add services', addedCount: 0 }
  }
}

/**
 * Update service approval status
 */
export async function updateServiceApprovalStatus(
  serviceId: string,
  approvalStatus: 'pending' | 'approved' | 'rejected'
): Promise<{ success: boolean; message: string }> {
  try {
    await requireUser()
    const supabase = await createClient()

    const { error } = await supabase
      .from('vehicle_services')
      .update({
        approval_status: approvalStatus,
        updated_at: new Date().toISOString()
      })
      .eq('id', serviceId)

    if (error) {
      return { success: false, message: 'Failed to update approval status' }
    }

    revalidatePath('/dashboard')
    return { success: true, message: `Service ${approvalStatus}` }
  } catch (error) {
    console.error('Update service approval status error:', error)
    return { success: false, message: 'Failed to update approval status' }
  }
}

/**
 * Calculate total service cost for a vehicle
 */
export async function calculateTotalServiceCost(vehicleId: string): Promise<{
  totalCost: number;
  approvedCost: number;
  pendingCost: number;
  error?: string;
}> {
  try {
    await requireUser()
    const { services, error } = await getVehicleServices(vehicleId)

    if (error) {
      return { totalCost: 0, approvedCost: 0, pendingCost: 0, error }
    }

    const totalCost = services.reduce((sum, s) => sum + (s.service_cost || 0), 0)
    const approvedCost = services
      .filter(s => s.approval_status === 'approved')
      .reduce((sum, s) => sum + (s.service_cost || 0), 0)
    const pendingCost = services
      .filter(s => s.approval_status === 'pending')
      .reduce((sum, s) => sum + (s.service_cost || 0), 0)

    return { totalCost, approvedCost, pendingCost }
  } catch (error) {
    console.error('Calculate total service cost error:', error)
    return { totalCost: 0, approvedCost: 0, pendingCost: 0, error: 'Calculation failed' }
  }
}

// ============================================================================
// VEHICLE DOCUMENTS ACTIONS
// ============================================================================

/**
 * Get all documents for a vehicle
 */
export async function getVehicleDocuments(vehicleId: string): Promise<{
  documents: VehicleDocument[];
  error?: string;
}> {
  try {
    await requireUser()
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('vehicle_documents')
      .select('*')
      .eq('vehicle_id', vehicleId)
      .order('uploaded_at', { ascending: false })

    if (error) {
      return { documents: [], error: error.message }
    }

    return { documents: data as VehicleDocument[] }
  } catch (error) {
    console.error('Get vehicle documents error:', error)
    return { documents: [], error: 'Failed to fetch documents' }
  }
}

/**
 * Upload a document for a vehicle
 * Note: This assumes you're using Supabase Storage or another file storage service
 */
export async function uploadVehicleDocument(
  vehicleId: string,
  documentType: 'repair_order' | 'invoice' | 'photo' | 'other',
  fileUrl: string,
  fileName: string,
  fileSize?: number,
  mimeType?: string,
  uploadedBy?: string,
  notes?: string
): Promise<{ success: boolean; message: string; documentId?: string }> {
  try {
    await requireUser()
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('vehicle_documents')
      .insert({
        vehicle_id: vehicleId,
        document_type: documentType,
        document_url: fileUrl,
        file_name: fileName,
        file_size: fileSize,
        mime_type: mimeType,
        uploaded_by: uploadedBy,
        notes: notes,
        uploaded_at: new Date().toISOString()
      })
      .select()
      .single()

    if (error) {
      return { success: false, message: 'Failed to upload document' }
    }

    revalidatePath('/dashboard')
    return { 
      success: true, 
      message: 'Document uploaded successfully',
      documentId: data.id
    }
  } catch (error) {
    console.error('Upload vehicle document error:', error)
    return { success: false, message: 'Failed to upload document' }
  }
}

/**
 * Delete a vehicle document
 */
export async function deleteVehicleDocument(
  documentId: string
): Promise<{ success: boolean; message: string }> {
  try {
    await requireUser()
    const supabase = await createClient()

    // Get document info first (to delete from storage if needed)
    const { data: doc } = await supabase
      .from('vehicle_documents')
      .select('*')
      .eq('id', documentId)
      .single()

    // Delete from database
    const { error } = await supabase
      .from('vehicle_documents')
      .delete()
      .eq('id', documentId)

    if (error) {
      return { success: false, message: 'Failed to delete document' }
    }

    // TODO: Delete from storage if using Supabase Storage
    // if (doc && doc.document_url.includes('supabase')) {
    //   const path = extractPathFromUrl(doc.document_url)
    //   await supabase.storage.from('vehicle-documents').remove([path])
    // }

    revalidatePath('/dashboard')
    return { success: true, message: 'Document deleted successfully' }
  } catch (error) {
    console.error('Delete vehicle document error:', error)
    return { success: false, message: 'Failed to delete document' }
  }
}

/**
 * Get documents by type
 */
export async function getDocumentsByType(
  vehicleId: string,
  documentType: 'repair_order' | 'invoice' | 'photo' | 'other'
): Promise<{ documents: VehicleDocument[]; error?: string }> {
  try {
    await requireUser()
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('vehicle_documents')
      .select('*')
      .eq('vehicle_id', vehicleId)
      .eq('document_type', documentType)
      .order('uploaded_at', { ascending: false })

    if (error) {
      return { documents: [], error: error.message }
    }

    return { documents: data as VehicleDocument[] }
  } catch (error) {
    console.error('Get documents by type error:', error)
    return { documents: [], error: 'Failed to fetch documents' }
  }
}

/**
 * Extract services from text (simple parser)
 * This is a basic implementation - in production, you'd use AI/ML for better extraction
 */
export async function extractServicesFromText(
  text: string
): Promise<{ services: Partial<VehicleService>[]; error?: string }> {
  try {
    const services: Partial<VehicleService>[] = []
    
    // Simple line-by-line parsing
    // Expected format: "SERVICE_CODE - Description - $COST"
    const lines = text.split('\n').filter(line => line.trim())
    
    for (const line of lines) {
      // Try to extract service code, description, and cost
      const match = line.match(/^([A-Z0-9-]+)\s*-\s*(.+?)\s*-?\s*\$?(\d+\.?\d*)$/i)
      
      if (match) {
        services.push({
          service_code: match[1].trim(),
          service_description: match[2].trim(),
          service_cost: parseFloat(match[3]),
          payment_status: 'pending',
          approval_status: 'pending'
        })
      } else {
        // If no match, treat entire line as description
        services.push({
          service_code: '',
          service_description: line.trim(),
          service_cost: 0,
          payment_status: 'pending',
          approval_status: 'pending'
        })
      }
    }

    return { services }
  } catch (error) {
    console.error('Extract services from text error:', error)
    return { services: [], error: 'Failed to extract services' }
  }
}

/**
 * Update document notes
 */
export async function updateDocumentNotes(
  documentId: string,
  notes: string
): Promise<{ success: boolean; message: string }> {
  try {
    await requireUser()
    const supabase = await createClient()

    const { error } = await supabase
      .from('vehicle_documents')
      .update({ notes })
      .eq('id', documentId)

    if (error) {
      return { success: false, message: 'Failed to update notes' }
    }

    revalidatePath('/dashboard')
    return { success: true, message: 'Notes updated successfully' }
  } catch (error) {
    console.error('Update document notes error:', error)
    return { success: false, message: 'Failed to update notes' }
  }
}

// Made with Bob
