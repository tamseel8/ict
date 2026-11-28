/* =========================================================
   data-layer.js — Now powered by Supabase!
   ========================================================= */

function handleError(error, context) {
  console.error(`Error in ${context}:`, error);
  alert(`Database Error: ${error.message}`);
}

// ---------- PATIENTS ----------
async function getPatients() {
  const { data, error } = await supabaseClient.from('patients').select('*').order('created_at', { ascending: false });
  if (error) { handleError(error, 'getPatients'); return []; }
  return data.map(p => ({ ...p, createdAt: p.created_at }));
}
async function createPatient(patientData) {
  const { id, name, age, gender, phone, address } = patientData;
  const { error } = await supabaseClient.from('patients').insert({ id, name, age, gender, phone, address });
  if (error) handleError(error, 'createPatient');
}
async function updatePatient(patientData) {
  const { id, name, age, gender, phone, address } = patientData;
  const { error } = await supabaseClient.from('patients').update({ name, age, gender, phone, address }).eq('id', id);
  if (error) handleError(error, 'updatePatient');
}
async function deletePatient(id) {
  const { error } = await supabaseClient.from('patients').delete().eq('id', id);
  if (error) handleError(error, 'deletePatient');
}
async function getNextPatientId() {
  const { data, error } = await supabaseClient.from('patients').select('id');
  if (error) { handleError(error, 'getNextPatientId'); return "PT-0001"; }
  if (data.length === 0) return "PT-0001";
  const numbers = data.map(p => parseInt(p.id.replace("PT-", ""), 10));
  return "PT-" + String(Math.max(...numbers) + 1).padStart(4, "0");
}

// ---------- STAFF ----------
async function getStaff() {
  const { data, error } = await supabaseClient.from('staff').select('*');
  if (error) { handleError(error, 'getStaff'); return []; }
  return data;
}
async function getDoctors() {
  const { data, error } = await supabaseClient.from('staff').select('*').eq('role', 'doctor');
  if (error) { handleError(error, 'getDoctors'); return []; }
  return data;
}
async function createStaff(staffData) {
  const { error } = await supabaseClient.from('staff').insert(staffData);
  if (error) handleError(error, 'createStaff');
}
async function updateStaff(staffData) {
  const { error } = await supabaseClient.from('staff').update(staffData).eq('id', staffData.id);
  if (error) handleError(error, 'updateStaff');
}
async function deleteStaff(id) {
  const { error } = await supabaseClient.from('staff').delete().eq('id', id);
  if (error) handleError(error, 'deleteStaff');
}
async function getNextStaffId(role) {
  const prefix = role === "doctor" ? "DR-" : "ST-";
  const { data, error } = await supabaseClient.from('staff').select('id').like('id', `${prefix}%`);
  if (error) { handleError(error, 'getNextStaffId'); return prefix + "01"; }
  if (data.length === 0) return prefix + "01";
  const numbers = data.map(s => parseInt(s.id.replace(prefix, ""), 10));
  return prefix + String(Math.max(...numbers) + 1).padStart(2, "0");
}

// ---------- APPOINTMENTS ----------
async function getAppointments() {
  const { data, error } = await supabaseClient.from('appointments').select('*');
  if (error) { handleError(error, 'getAppointments'); return []; }
  return data.map(a => ({ ...a, patientId: a.patient_id, doctorId: a.doctor_id }));
}
async function createAppointment(apptData) {
  const { id, patientId, doctorId, date, time, reason, status } = apptData;
  const { error } = await supabaseClient.from('appointments').insert({ id, patient_id: patientId, doctor_id: doctorId, date, time, reason, status });
  if (error) handleError(error, 'createAppointment');
}
async function updateAppointment(apptData) {
  const { id, patientId, doctorId, date, time, reason, status } = apptData;
  const { error } = await supabaseClient.from('appointments').update({ patient_id: patientId, doctor_id: doctorId, date, time, reason, status }).eq('id', id);
  if (error) handleError(error, 'updateAppointment');
}
async function deleteAppointment(id) {
  const { error } = await supabaseClient.from('appointments').delete().eq('id', id);
  if (error) handleError(error, 'deleteAppointment');
}
async function getNextAppointmentId() {
  const { data, error } = await supabaseClient.from('appointments').select('id');
  if (error) { handleError(error, 'getNextAppointmentId'); return "APT-001"; }
  if (data.length === 0) return "APT-001";
  const numbers = data.map(a => parseInt(a.id.replace("APT-", ""), 10));
  return "APT-" + String(Math.max(...numbers) + 1).padStart(3, "0");
}
async function checkAppointmentConflict(doctorId, date, time, excludeId = null) {
  let query = supabaseClient.from('appointments').select('id').eq('doctor_id', doctorId).eq('date', date).eq('time', time).neq('status', 'Cancelled');
  if (excludeId) query = query.neq('id', excludeId);
  const { data, error } = await query;
  if (error) { handleError(error, 'checkConflict'); return false; }
  return data.length > 0;
}

// ---------- MEDICAL RECORDS ----------
async function getMedicalRecords() {
  const { data, error } = await supabaseClient.from('medical_records').select('*');
  if (error) { handleError(error, 'getMedicalRecords'); return []; }
  return data.map(r => ({ ...r, patientId: r.patient_id, doctorId: r.doctor_id, treatmentNotes: r.treatment_notes }));
}
async function createMedicalRecord(recordData) {
  const { id, patientId, doctorId, date, symptoms, diagnosis, treatmentNotes, prescription } = recordData;
  const { error } = await supabaseClient.from('medical_records').insert({ id, patient_id: patientId, doctor_id: doctorId, date, symptoms, diagnosis, treatment_notes: treatmentNotes, prescription });
  if (error) handleError(error, 'createMedicalRecord');
}
async function updateMedicalRecord(recordData) {
  const { id, patientId, doctorId, date, symptoms, diagnosis, treatmentNotes, prescription } = recordData;
  const { error } = await supabaseClient.from('medical_records').update({ patient_id: patientId, doctor_id: doctorId, date, symptoms, diagnosis, treatment_notes: treatmentNotes, prescription }).eq('id', id);
  if (error) handleError(error, 'updateMedicalRecord');
}
async function deleteMedicalRecord(id) {
  const { error } = await supabaseClient.from('medical_records').delete().eq('id', id);
  if (error) handleError(error, 'deleteMedicalRecord');
}
async function getNextMedicalRecordId() {
  const { data, error } = await supabaseClient.from('medical_records').select('id');
  if (error) { handleError(error, 'getNextMedicalRecordId'); return "MR-001"; }
  if (data.length === 0) return "MR-001";
  const numbers = data.map(r => parseInt(r.id.replace("MR-", ""), 10));
  return "MR-" + String(Math.max(...numbers) + 1).padStart(3, "0");
}

// ---------- BILLING ----------
async function getInvoices() {
  const { data, error } = await supabaseClient.from('invoices').select('*');
  if (error) { handleError(error, 'getInvoices'); return []; }
  return data.map(inv => ({ ...inv, patientId: inv.patient_id, totalAmount: inv.total_amount, amountPaid: inv.amount_paid }));
}
async function createInvoice(invoiceData) {
  const { id, patientId, date, totalAmount, amountPaid } = invoiceData;
  const { error } = await supabaseClient.from('invoices').insert({ id, patient_id: patientId, date, total_amount: totalAmount, amount_paid: amountPaid });
  if (error) handleError(error, 'createInvoice');
}
async function recordPayment(invoiceId, paymentAmount) {
  const { data, error: fetchError } = await supabaseClient.from('invoices').select('amount_paid').eq('id', invoiceId).single();
  if (fetchError) { handleError(fetchError, 'fetchInvoice'); return; }
  const newPaidAmount = data.amount_paid + paymentAmount;
  const { error: updateError } = await supabaseClient.from('invoices').update({ amount_paid: newPaidAmount }).eq('id', invoiceId);
  if (updateError) handleError(updateError, 'recordPayment');
}
async function deleteInvoice(id) {
  const { error } = await supabaseClient.from('invoices').delete().eq('id', id);
  if (error) handleError(error, 'deleteInvoice');
}
async function getNextInvoiceId() {
  const { data, error } = await supabaseClient.from('invoices').select('id');
  if (error) { handleError(error, 'getNextInvoiceId'); return "INV-001"; }
  if (data.length === 0) return "INV-001";
  const numbers = data.map(inv => parseInt(inv.id.replace("INV-", ""), 10));
  return "INV-" + String(Math.max(...numbers) + 1).padStart(3, "0");
}
function getInvoiceStatus(invoice) {
  if (invoice.amountPaid >= invoice.totalAmount) return "Paid";
  if (invoice.amountPaid > 0) return "Partial";
  return "Unpaid";
}

// ---------- INVENTORY ----------
async function getMedicines() {
  const { data, error } = await supabaseClient.from('medicines').select('*');
  if (error) { handleError(error, 'getMedicines'); return []; }
  return data.map(m => ({ ...m, reorderLevel: m.reorder_level, expiryDate: m.expiry_date }));
}
async function createMedicine(medicineData) {
  const { id, name, stock, reorderLevel, price, expiryDate } = medicineData;
  const { error } = await supabaseClient.from('medicines').insert({ id, name, stock, reorder_level: reorderLevel, price, expiry_date: expiryDate });
  if (error) handleError(error, 'createMedicine');
}
async function updateMedicine(medicineData) {
  const { id, name, stock, reorderLevel, price, expiryDate } = medicineData;
  const { error } = await supabaseClient.from('medicines').update({ name, stock, reorder_level: reorderLevel, price, expiry_date: expiryDate }).eq('id', id);
  if (error) handleError(error, 'updateMedicine');
}
async function deleteMedicine(id) {
  const { error } = await supabaseClient.from('medicines').delete().eq('id', id);
  if (error) handleError(error, 'deleteMedicine');
}
async function getNextMedicineId() {
  const { data, error } = await supabaseClient.from('medicines').select('id');
  if (error) { handleError(error, 'getNextMedicineId'); return "MED-001"; }
  if (data.length === 0) return "MED-001";
  const numbers = data.map(m => parseInt(m.id.replace("MED-", ""), 10));
  return "MED-" + String(Math.max(...numbers) + 1).padStart(3, "0");
}

// ---------- DASHBOARD STATS ----------
async function getDashboardStats() {
  const [patientsRes, appointmentsRes, invoicesRes, medicinesRes, staffRes] = await Promise.all([
    supabaseClient.from('patients').select('*', { count: 'exact', head: true }),
    supabaseClient.from('appointments').select('*'),
    supabaseClient.from('invoices').select('*'),
    supabaseClient.from('medicines').select('*'),
    supabaseClient.from('staff').select('*').eq('role', 'doctor')
  ]);

  const todayStr = getTodayStr();
  const thisMonthStr = todayStr.substring(0, 7);

  const totalPatients = patientsRes.count || 0;
  const todaysAppointments = appointmentsRes.data ? appointmentsRes.data.filter(a => a.date === todayStr).length : 0;
  const totalDoctors = staffRes.data ? staffRes.data.length : 0;
  const monthlyRevenue = invoicesRes.data ? invoicesRes.data.filter(inv => inv.date.startsWith(thisMonthStr)).reduce((sum, inv) => sum + inv.amount_paid, 0) : 0;
  const lowStockCount = medicinesRes.data ? medicinesRes.data.filter(m => m.stock <= m.reorder_level).length : 0;

  return { totalPatients, todaysAppointments, totalDoctors, monthlyRevenue, lowStockCount };
}
// ---------- CHAT FUNCTIONS ----------

async function getMessages(userA_id, userB_id) {
  const { data, error } = await supabaseClient
    .from('messages')
    .select('*')
    .or(`and(sender_id.eq.${userA_id},receiver_id.eq.${userB_id}),and(sender_id.eq.${userB_id},receiver_id.eq.${userA_id})`)
    .order('created_at', { ascending: true }); // Oldest to newest
  
  if (error) { handleError(error, 'getMessages'); return []; }
  return data;
}

async function sendMessage(senderId, receiverId, content) {
  const { error } = await supabaseClient.from('messages').insert({
    sender_id: senderId,
    receiver_id: receiverId,
    content: content
  });
  if (error) handleError(error, 'sendMessage');
}