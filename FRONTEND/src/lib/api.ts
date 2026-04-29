
import { MEDICINES_SEED } from './mockData';
const BASE_URL = 'http://localhost:8000/api';
// Helper to get from localStorage
const getFromStorage = (key: string, defaultValue: any) => {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : defaultValue;
};

// Helper to save to localStorage
const saveToStorage = (key: string, data: any) => {
  localStorage.setItem(key, JSON.stringify(data));
};

export const api = {
  // AI Analysis (Backend)
  analyzePrescription: async (base64Data: string, mimeType: string) => {
    try {
      // 1. Convert base64 to a real File object
      const byteCharacters = atob(base64Data);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: mimeType });
      const safeMimeType = mimeType || 'image/jpeg';
      const file = new File([blob], "prescription.jpg", { type: safeMimeType });

      // 2. Upload to Backend OCR
      const formData = new FormData();
      formData.append('file', file);

      const token = localStorage.getItem('token'); // Assuming you store auth token
      
      const ocrResponse = await fetch(`${BASE_URL}/ocr/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (!ocrResponse.ok) throw new Error('OCR Upload failed');
      const ocrData = await ocrResponse.json();

      // 3. Process the extracted text to get structured medicines
      const processResponse = await fetch(`${BASE_URL}/prescriptions/process`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          raw_text: ocrData.extracted_text
        })
      });

      if (!processResponse.ok) throw new Error('Prescription processing failed');
      const result = await processResponse.json();

      // 4. Return data in the format the frontend expects
      return {
        patientName: result.patient_name || "",
        date: new Date().toISOString().split('T')[0],
        doctorName: result.doctor_name || "",
        medicines: (result.raw_medicines || result.prescription.medicines).map((m: any) => ({
          name: m.medicine_name,
          dosage: m.dosage || "As directed",
          frequency: m.frequency || "Once daily",
          duration: m.duration || "5 days",
          priority_level: m.priority_level || "Regular"
        })),
        notes: "Analysis complete using MediScan AI Backend.",
        warnings: []
      };
    } catch (error) {
      console.error("OCR Error:", error);
      throw error;
    }
  },

  // Medicines (Fetching from Backend)
  getMedicines: async (search: string = "", category: string = "") => {
    try {
      const token = localStorage.getItem('token');
      let url = `${BASE_URL}/medicines?per_page=100`;
      
      if (search) {
        url = `${BASE_URL}/medicines/search?q=${encodeURIComponent(search)}&limit=100`;
      }
      
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (!res.ok) throw new Error("Failed to fetch from backend");
      const data = await res.json();
      
      // Backend paginated endpoint returns { medicines: [...] }, search returns [...]
      let rawResults = search ? data : (data.medicines || []);
      
      // Map backend schema to frontend schema
      let results = rawResults.map((m: any) => ({
        id: m.id,
        name: m.medicine_name || m.brand_name || "Unknown Medicine",
        generic_name: m.generic_name || "Unknown Generic",
        description: m.uses || "Standard medical use. See doctor for details.",
        category: m.category || "General",
        price: m.price || Math.floor(Math.random() * 50) + 5,
        stock: m.stock !== undefined ? m.stock : Math.floor(Math.random() * 500)
      }));
      
      if (category && category !== 'All') {
        results = results.filter((m: any) => m.category === category || String(m.category).includes(category));
      }
      
      return { data: results };
    } catch (err) {
      console.error("Backend fetch failed, falling back to MEDICINES_SEED", err);
      let results = MEDICINES_SEED;
      if (search) {
        const lowerSearch = search.toLowerCase();
        results = results.filter(m => 
          m.name.toLowerCase().includes(lowerSearch) || 
          m.generic_name.toLowerCase().includes(lowerSearch) || 
          m.description.toLowerCase().includes(lowerSearch)
        );
      }
      if (category && category !== 'All') {
        results = results.filter(m => m.category === category);
      }
      return { data: results };
    }
  },

  getMedicineById: async (id: number) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${BASE_URL}/medicines/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error("Not found");
      const m = await res.json();
      return {
        id: m.id,
        name: m.medicine_name,
        generic_name: m.generic_name,
        description: m.uses,
        category: m.category,
        price: m.price || 15.00,
        stock: m.stock || 100
      };
    } catch {
      const med = MEDICINES_SEED.find(m => m.id === id);
      if (!med) throw new Error("Medicine not found");
      return med;
    }
  },

  getCategories: async () => {
    // Return standard top-level categories since the Kaggle dataset might have hundreds of messy ones
    return { data: ['Antibiotics', 'Cardiovascular', 'Diabetes', 'Psychiatric', 'Pain Relief', 'Gastrointestinal', 'Allergy', 'Respiratory', 'Endocrine'] };
  },

  // Prescriptions (LocalStorage)
  getPrescriptions: async () => {
    const prescriptions = getFromStorage('mediscan_prescriptions', []);
    // Sort by priority similar to backend
    const priorityMap: Record<string, number> = {
      'Critical': 1,
      'High Priority': 2,
      'Urgent': 3,
      'Regular': 4
    };
    
    const sorted = [...prescriptions].sort((a, b) => {
      const pa = priorityMap[a.priority_level] || 5;
      const pb = priorityMap[b.priority_level] || 5;
      if (pa !== pb) return pa - pb;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
    
    return { data: sorted };
  },

  savePrescription: async (payload: any) => {
    const prescriptions = getFromStorage('mediscan_prescriptions', []);
    const newId = Date.now() + Math.floor(Math.random() * 1000);
    const newPrescription = {
      ...payload,
      id: newId,
      delivery_status: 'Pending',
      created_at: new Date().toISOString()
    };
    
    prescriptions.push(newPrescription);
    saveToStorage('mediscan_prescriptions', prescriptions);
    
    // Update stats
    const stats = getFromStorage('mediscan_stats', { wellness_score: 92, total_savings: 1240.50, active_prescriptions: 0 });
    stats.active_prescriptions += 1;
    saveToStorage('mediscan_stats', stats);
    
    return { message: "Prescription Saved", id: newId };
  },

  updatePrescriptionStatus: async (id: number, status: string) => {
    const prescriptions = getFromStorage('mediscan_prescriptions', []);
    const updated = prescriptions.map((p: any) => p.id === id ? { ...p, delivery_status: status } : p);
    saveToStorage('mediscan_prescriptions', updated);
    return { message: "Status updated successfully" };
  },

  getPrescriptionStatus: async (ids: number[]) => {
    const prescriptions = getFromStorage('mediscan_prescriptions', []);
    const results = prescriptions
      .filter((p: any) => ids.includes(p.id))
      .map((p: any) => ({ id: p.id, delivery_status: p.delivery_status }));
    return { data: results };
  },

  clearAllPrescriptions: async () => {
    const prescriptions = getFromStorage('mediscan_prescriptions', []);
    const updated = prescriptions.map((p: any) => p.delivery_status === 'Pending' ? { ...p, delivery_status: 'Cleared' } : p);
    saveToStorage('mediscan_prescriptions', updated);
    return { message: "All prescriptions cleared" };
  },

  // User Stats
  getUserStats: async (id: number) => {
    return getFromStorage('mediscan_stats', { wellness_score: 92, total_savings: 1240.50, active_prescriptions: 0 });
  }
};
