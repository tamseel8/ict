/* =========================================================
   mock-data.js — Fictional seed data
   ========================================================= */

function getMockData() {
  const todayStr = getTodayStr();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = getTodayStr(yesterday);

  // Helper for expiry dates
  const nextYear = new Date(); nextYear.setFullYear(nextYear.getFullYear() + 1);
  const nextYearStr = getTodayStr(nextYear);
  const soon = new Date(); soon.setDate(soon.getDate() + 15); // Expiring in 15 days
  const soonStr = getTodayStr(soon);
  const expired = new Date(); expired.setDate(expired.getDate() - 10); // Expired 10 days ago
  const expiredStr = getTodayStr(expired);

  return {
    staff: [
      { id: "DR-01", name: "Dr. Tunde Adeyemi", role: "doctor", specialization: "General Practitioner", phone: "555-0201", email: "dr.adeyemi@clinic.example", availability: "Mon-Fri, 9am-5pm" },
      { id: "DR-02", name: "Dr. Sarah Jenkins", role: "doctor", specialization: "Pediatrics", phone: "555-0202", email: "dr.jenkins@clinic.example", availability: "Mon-Thu, 10am-6pm" },
      { id: "DR-03", name: "Dr. Raj Patel", role: "doctor", specialization: "Cardiology", phone: "555-0203", email: "dr.patel@clinic.example", availability: "Tue-Sat, 8am-4pm" },
      { id: "ST-01", name: "Chidi Okafor", role: "receptionist", specialization: "", phone: "555-0301", email: "front.desk@clinic.example", availability: "Mon-Fri, 8am-4pm" },
      { id: "ST-02", name: "Amina Bello", role: "admin", specialization: "Clinic Manager", phone: "555-0401", email: "admin@clinic.example", availability: "Mon-Fri, 9am-5pm" }
    ],
    patients: [
      { id: "PT-0001", name: "John Doe", age: 45, gender: "Male", phone: "555-0101", address: "123 Main St", createdAt: yesterdayStr },
      { id: "PT-0002", name: "Jane Smith", age: 32, gender: "Female", phone: "555-0102", address: "456 Oak Ave", createdAt: yesterdayStr },
      { id: "PT-0003", name: "Samuel Green", age: 8, gender: "Male", phone: "555-0103", address: "789 Pine Rd", createdAt: todayStr },
      { id: "PT-0004", name: "Maria Garcia", age: 60, gender: "Female", phone: "555-0104", address: "321 Elm St", createdAt: todayStr },
      { id: "PT-0005", name: "David Lee", age: 28, gender: "Male", phone: "555-0105", address: "654 Maple Dr", createdAt: todayStr }
    ],
    appointments: [
      { id: "APT-001", patientId: "PT-0001", doctorId: "DR-01", date: todayStr, time: "09:00", status: "Completed", reason: "Checkup" },
      { id: "APT-002", patientId: "PT-0002", doctorId: "DR-01", date: todayStr, time: "10:30", status: "Scheduled", reason: "Headache" },
      { id: "APT-003", patientId: "PT-0003", doctorId: "DR-02", date: todayStr, time: "11:15", status: "Scheduled", reason: "Vaccination" },
      { id: "APT-004", patientId: "PT-0004", doctorId: "DR-03", date: todayStr, time: "14:00", status: "Scheduled", reason: "Chest pain" },
      { id: "APT-005", patientId: "PT-0005", doctorId: "DR-02", date: yesterdayStr, time: "15:30", status: "Completed", reason: "Fever" }
    ],
    invoices: [
      { id: "INV-001", patientId: "PT-0001", date: todayStr, totalAmount: 50, amountPaid: 50 },
      { id: "INV-002", patientId: "PT-0002", date: todayStr, totalAmount: 120, amountPaid: 50 },
      { id: "INV-003", patientId: "PT-0003", date: todayStr, totalAmount: 75, amountPaid: 0 },
      { id: "INV-004", patientId: "PT-0005", date: yesterdayStr, totalAmount: 50, amountPaid: 50 }
    ],
    medicines: [
      { id: "MED-001", name: "Paracetamol 500mg", stock: 100, reorderLevel: 20, price: 5.00, expiryDate: nextYearStr },
      { id: "MED-002", name: "Amoxicillin 250mg", stock: 15, reorderLevel: 30, price: 12.50, expiryDate: nextYearStr }, // Low Stock
      { id: "MED-003", name: "Ibuprofen 400mg", stock: 50, reorderLevel: 15, price: 8.00, expiryDate: soonStr }, // Expiring Soon
      { id: "MED-004", name: "Salbutamol Inhaler", stock: 5, reorderLevel: 10, price: 25.00, expiryDate: expiredStr } // Low Stock & Expired
    ],
    medicalRecords: [
      {
        id: "MR-001", patientId: "PT-0001", doctorId: "DR-01", date: todayStr,
        symptoms: "Mild fever and cough for 3 days.", diagnosis: "Common Cold",
        treatmentNotes: "Advised bed rest and plenty of fluids.", prescription: "Paracetamol 500mg - 1 tab twice a day for 3 days."
      }
    ]
  };
}