const session = requireAuth();

async function initPage() {
  if (!session) return;
  renderAppShell();
  
  const tbody = document.getElementById("appointments-table-body");
  if (tbody) tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted">Loading appointments...</td></tr>`;

  try {
    await renderAppointmentTable();
    document.getElementById("search-input").addEventListener("input", renderAppointmentTable);
    document.getElementById("status-filter").addEventListener("change", renderAppointmentTable);
    setupModals();
  } catch (error) {
    console.error("Appointments Error:", error);
    if (tbody) tbody.innerHTML = `<tr><td colspan="6" class="text-center text-danger">Error loading appointments. Check console (F12).</td></tr>`;
  }
}

function setupModals() {
  const modal = document.getElementById("appointment-modal");
  const deleteModal = document.getElementById("delete-modal");
  const form = document.getElementById("appointment-form");
  const formTitle = document.getElementById("modal-title");
  const errorBox = document.getElementById("form-error");
  
  const inputId = document.getElementById("a-id");
  const inputPatient = document.getElementById("a-patient");
  const inputDoctor = document.getElementById("a-doctor");
  const inputDate = document.getElementById("a-date");
  const inputTime = document.getElementById("a-time");
  const inputReason = document.getElementById("a-reason");
  const inputStatus = document.getElementById("a-status");
  const statusField = document.getElementById("status-field");

  const btnOpen = document.getElementById("btn-open-modal");
  const btnClose = document.getElementById("btn-close-modal");
  const btnCancel = document.getElementById("btn-cancel");

  async function populateDropdowns() {
    const patients = await getPatients();
    const doctors = await getDoctors();
    
    inputPatient.innerHTML = '<option value="">Select a patient...</option>' + 
      patients.map(p => `<option value="${p.id}">${escapeHtml(p.name)} (${p.id})</option>`).join("");
      
    inputDoctor.innerHTML = '<option value="">Select a doctor...</option>' + 
      doctors.map(d => `<option value="${d.id}">${escapeHtml(d.name)} - ${escapeHtml(d.specialization)}</option>`).join("");
  }

  btnOpen.addEventListener("click", async function() {
    form.reset();
    inputId.value = "";
    await populateDropdowns();
    
    formTitle.textContent = "Schedule Appointment";
    statusField.hidden = true; 
    inputDate.value = getTodayStr(); 
    errorBox.hidden = true;
    modal.classList.add("is-open");
  });

  function closeModal() { modal.classList.remove("is-open"); }
  btnClose.addEventListener("click", closeModal);
  btnCancel.addEventListener("click", closeModal);
  modal.addEventListener("click", function(e) { if (e.target === modal) closeModal(); });

  form.addEventListener("submit", async function(e) {
    e.preventDefault();
    errorBox.hidden = true;

    const patientId = inputPatient.value;
    const doctorId = inputDoctor.value;
    const date = inputDate.value;
    const time = inputTime.value;
    const reason = inputReason.value.trim();

    if (!patientId || !doctorId || !date || !time || !reason) {
      errorBox.textContent = "Please fill in all required fields.";
      errorBox.hidden = false;
      return;
    }

    const isEdit = inputId.value !== "";
    const existingId = isEdit ? inputId.value : null;
    const hasConflict = await checkAppointmentConflict(doctorId, date, time, existingId);
    
    if (hasConflict) {
      errorBox.textContent = "This doctor is already booked at that date and time.";
      errorBox.hidden = false;
      return;
    }

    const saveBtn = form.querySelector('button[type="submit"]');
    saveBtn.textContent = "Saving...";
    saveBtn.disabled = true;

    try {
      if (isEdit) {
        const statusValue = inputStatus.value || "Scheduled";
        await updateAppointment({ id: inputId.value, patientId, doctorId, date, time, reason, status: statusValue });
        if(typeof showToast === 'function') showToast("Appointment updated!", "success");
      } else {
        const apptId = await getNextAppointmentId();
        await createAppointment({ id: apptId, patientId, doctorId, date, time, reason, status: "Scheduled" });
        if(typeof showToast === 'function') showToast("Appointment booked!", "success");
      }
      closeModal();
      await renderAppointmentTable();
    } catch (err) {
      errorBox.textContent = "Database error: " + err.message;
      errorBox.hidden = false;
    } finally {
      saveBtn.textContent = "Save Appointment";
      saveBtn.disabled = false;
    }
  });

  const btnCloseDelete = document.getElementById("btn-close-delete");
  const btnCancelDelete = document.getElementById("btn-cancel-delete");
  const btnConfirmDelete = document.getElementById("btn-confirm-delete");
  let apptIdToDelete = null;

  function closeDeleteModal() { deleteModal.classList.remove("is-open"); }
  btnCloseDelete.addEventListener("click", closeDeleteModal);
  btnCancelDelete.addEventListener("click", closeDeleteModal);
  deleteModal.addEventListener("click", function(e) { if (e.target === deleteModal) closeDeleteModal(); });

  btnConfirmDelete.addEventListener("click", async function() {
    if (apptIdToDelete) {
      await deleteAppointment(apptIdToDelete);
      closeDeleteModal();
      await renderAppointmentTable();
      if(typeof showToast === 'function') showToast("Appointment deleted.", "danger");
    }
  });

  document.getElementById("appointments-table-body").addEventListener("click", async function(e) {
    const btn = e.target.closest("button");
    if (!btn) return;

    const apptId = btn.dataset.id;
    const action = btn.dataset.action;
    const appts = await getAppointments();
    const appt = appts.find(a => a.id === apptId);

    if (action === "edit" && appt) {
      await populateDropdowns();
      inputId.value = appt.id;
      inputPatient.value = appt.patientId;
      inputDoctor.value = appt.doctorId;
      inputDate.value = appt.date;
      inputTime.value = appt.time;
      inputReason.value = appt.reason;
      inputStatus.value = appt.status;
      
      formTitle.textContent = "Edit Appointment";
      statusField.hidden = false; 
      errorBox.hidden = true;
      modal.classList.add("is-open");
    }

    if (action === "delete" && appt) {
      apptIdToDelete = appt.id;
      deleteModal.classList.add("is-open");
    }
  });
}

async function renderAppointmentTable() {
  const [appts, patients, doctors] = await Promise.all([getAppointments(), getPatients(), getDoctors()]);
  const searchTerm = document.getElementById("search-input").value.toLowerCase().trim();
  const statusValue = document.getElementById("status-filter").value;

  const filtered = appts.filter(function(a) {
    const pt = patients.find(p => p.id === a.patientId);
    const dr = doctors.find(d => d.id === a.doctorId);
    const ptName = pt ? pt.name.toLowerCase() : "";
    const drName = dr ? dr.name.toLowerCase() : "";

    const matchesSearch = ptName.includes(searchTerm) || drName.includes(searchTerm);
    const matchesStatus = statusValue === "" || a.status === statusValue;
    return matchesSearch && matchesStatus;
  });

  const tbody = document.getElementById("appointments-table-body");
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted" style="padding: 32px;">No appointments found.</td></tr>`;
    return;
  }

  const sorted = [...filtered].sort((a, b) => b.date.localeCompare(a.date));

  tbody.innerHTML = sorted.map(function(a) {
    const pt = patients.find(p => p.id === a.patientId);
    const dr = doctors.find(d => d.id === a.doctorId);
    let badgeClass = a.status === "Completed" ? "badge-success" : (a.status === "Cancelled" ? "badge-danger" : "badge-info");

    return `
      <tr>
        <td><strong>${a.date}</strong><br><span class="text-muted" style="font-size: 12px;">${a.time}</span></td>
        <td>${pt ? escapeHtml(pt.name) : "Unknown Patient"}</td>
        <td>${dr ? escapeHtml(dr.name) : "Unknown Doctor"}</td>
        <td>${escapeHtml(a.reason)}</td>
        <td><span class="badge ${badgeClass}">${a.status}</span></td>
        <td>
          <div class="action-btns">
            <button class="btn-icon" data-action="edit" data-id="${a.id}" title="Edit">✏️</button>
            <button class="btn-icon btn-icon--danger" data-action="delete" data-id="${a.id}" title="Delete">🗑️</button>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

initPage();