'use server'

import PDFParser from "pdf2json";
import Groq from "groq-sdk";
import { requireUser } from '@/lib/auth-guard'

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

interface ServiceItem {
  code: string;
  description: string;
  cost: string;
  payType: string;
}

interface AIResponse {
  success: boolean;
  services?: ServiceItem[];
  message?: string;
}

/**
 * NEW: Improved PDF parsing logic using pdf2json and Groq Llama 3.3
 * This replaces the previous unstable PDF.js implementation
 */
export async function parseServicePDF(formData: FormData): Promise<AIResponse> {
  const file = formData.get('file') as File;
  if (!file) {
    return { success: false, message: "No file uploaded" };
  }

  if (!process.env.GROQ_API_KEY || process.env.GROQ_API_KEY === 'your_groq_api_key_here') {
    return { success: false, message: "Groq API Key is missing. Please add GROQ_API_KEY to your .env file." };
  }

  try {
    await requireUser()
    // 1. Extract Text from PDF using pdf2json (The most stable Node.js library)
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    const text = await new Promise<string>((resolve, reject) => {
      const pdfParser = new (PDFParser as any)(null, true);
      
      pdfParser.on("pdfParser_dataError", (errData: any) => reject(errData.parserError));
      pdfParser.on("pdfParser_dataReady", () => {
        resolve((pdfParser as any).getRawTextContent());
      });
      
      pdfParser.parseBuffer(buffer);
    });

    console.log("Extracted PDF Text Sample:", text.substring(0, 500) + "...");

    // 2. Use Groq to parse the text using successful prompt logic
    const prompt = `
      EXTRACT ALL SERVICE LINE ITEMS FROM THE REPAIR ORDER TEXT BELOW. 
      Look for codes like UVI, DETAIL, LOF, TIRE4, 4ALIGN, etc. 
      Format the result as a VALID JSON ARRAY of objects. 
      
      Each object MUST have these keys: 
      "code": The service code (e.g. UVI), 
      "description": The full description, 
      "cost": The numeric price only (e.g. 175.95), 
      "payType": Set this to "Internal Pay". 
      
      If no services are found, return []. 
      Return ONLY the JSON array. 
      
      TEXT FROM PDF: 
      ${text}
    `;

    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      model: "llama-3.3-70b-versatile",
      response_format: { type: "json_object" }
    });

    const responseText = chatCompletion.choices[0]?.message?.content || "[]";
    let extracted: any[] = [];
    
    try {
      const parsed = JSON.parse(responseText);
      if (Array.isArray(parsed)) {
        extracted = parsed;
      } else if (parsed.services && Array.isArray(parsed.services)) {
        extracted = parsed.services;
      } else if (parsed.items && Array.isArray(parsed.items)) {
        extracted = parsed.items;
      } else {
        // If it's an object where values are the items, or it's wrapped in one more level
        const values = Object.values(parsed);
        if (values.length > 0 && Array.isArray(values[0])) {
          extracted = values[0] as any[];
        } else {
          extracted = values;
        }
      }
    } catch (e) {
      console.error("JSON Parse Error from Groq:", responseText);
      return { success: false, message: "AI returned invalid data format." };
    }

    if (!Array.isArray(extracted)) extracted = [];

    // Normalize for frontend and return
    const formattedServices = extracted.map((item: any) => ({
      code: (item.code || "MISC").toUpperCase(),
      description: item.description || item.desc || "Service Item",
      payType: item.payType || item.pay || "Internal Pay",
      cost: item.cost ? item.cost.toString().replace(/[^0-9.]/g, '') : "0.00"
    }));

    return {
      success: true,
      services: formattedServices
    };

  } catch (err: any) {
    console.error("Extraction Failed:", err);
    return { success: false, message: `AI Extraction Failed: ${err.message || err}` };
  }
}

/**
 * Legacy wrapper for analyzePDF to maintain compatibility while using the better logic
 */
export async function analyzePDF(base64Data: string): Promise<AIResponse> {
  try {
    await requireUser()
    // Convert base64 back to a Blob/File
    const base64Content = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
    const buffer = Buffer.from(base64Content, 'base64');
    const blob = new Blob([buffer], { type: 'application/pdf' });
    const file = new File([blob], 'uploaded_file.pdf', { type: 'application/pdf' });
    
    const formData = new FormData();
    formData.append('file', file);
    
    return await parseServicePDF(formData);
  } catch (error) {
    console.error('Legacy PDF Analysis Error:', error);
    return { success: false, message: 'PDF analysis failed during conversion' };
  }
}

/**
 * AI Intelligence Hub: Query your live inventory
 */
export async function queryInventory(query: string): Promise<{ success: boolean; message: string }> {
  try {
    await requireUser()
    if (!process.env.GROQ_API_KEY) {
      return { success: false, message: "AI API Key is missing." };
    }

    // 1. Fetch live data context from Convex (via server-side logic)
    // Note: We'll need to import fetchVehicles or similar
    const { fetchVehicles } = await import('./vehicle-actions');
    const vehicles = await fetchVehicles();

    // 2. Prepare a compact data summary for the AI context
    const summary = vehicles.map(v => ({
      stock: v.stock,
      model: v.model,
      source: v.source,
      stage: v.detail_inspection_actual ? 'Completed' :
             v.detail_completed_actual ? 'Detail Finished' :
             v.detail_received_actual ? 'Detail In-Progress' :
             v.work_completed_actual ? 'Awaiting Detail' :
             v.approval_completed_actual ? 'Mechanical' :
             v.approval_sent_actual ? 'Awaiting Approval' :
             v.ro_open_ahmer_actual ? 'RO Opened' : 'Intake',
      isDelayed: false // Logic can be added to check against planned times
    }));

    // 3. Construct the prompt
    const prompt = `
      YOU ARE THE AM FORD OPERATIONS AI. 
      CONTEXT: You have access to the live vehicle inventory. 
      DATA: ${JSON.stringify(summary.slice(0, 50))} // Sending first 50 for context
      
      USER QUERY: "${query}"
      
      INSTRUCTIONS:
      - Be concise, professional, and data-driven.
      - If asked about counts, give specific numbers.
      - If asked about bottlenecks, identify which stages have the most vehicles.
      - Use bullet points for lists.
    `;

    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: "You are a helpful AI assistant for a car dealership operations center. You analyze inventory data and provide quick, accurate summaries."
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      model: "llama-3.3-70b-versatile",
    });

    return {
      success: true,
      message: chatCompletion.choices[0]?.message?.content || "I couldn't generate a response."
    };
  } catch (error: any) {
    console.error('AI Query Error:', error);
    return { success: false, message: `AI Error: ${error.message}` };
  }
}

// Made with Bob
