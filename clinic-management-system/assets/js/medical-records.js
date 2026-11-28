const session = requireAuth();

async function initPage() {
  if (!session) return;
  renderAppShell();
  
  document.getElementById("records-table-body").innerHTML = `<tr><td colspan="5" class="text-center text-muted">Loading records...</td></tr>`;
  
  await renderRecordsTable();
  document.getElementById("search-input").addEventListener("input", renderRecordsTable);
  setupModals();
}

function setupModals() {
  const modal = document.getElementById("record-modal");
  const viewModal = document.getElementById("view-modal");
  const deleteModal = document.getElementById("delete-modal");
  
  const form = document.getElementById("record-form");
  const formTitle = document.getElementById("modal-title");
  const errorBox = document.getElementById("form-error");
  
  const inputId = document.getElementById("r-id");
  const inputPatient = document.getElementById("r-patient");
  const inputDoctor = document.getElementById("r-doctor");
  const inputDate = document.getElementById("r-date");
  const inputSymptoms = document.getElementById("r-symptoms");
  const inputDiagnosis = document.getElementById("r-diagnosis");
  const inputTreatment = document.getElementById("r-treatment");
  const inputPrescription = document.getElementById("r-prescription");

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
    
    formTitle.textContent = "Add Medical Record";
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
    const symptoms = inputSymptoms.value.trim();
    const diagnosis = inputDiagnosis.value.trim();
    const treatmentNotes = inputTreatment.value.trim();
    const prescription = inputPrescription.value.trim();

    if (!patientId || !doctorId || !date || !symptoms || !diagnosis) {
      errorBox.textContent = "Please fill in all required fields marked with *.";
      errorBox.hidden = false;
      return;
    }

    const saveBtn = form.querySelector('button[type="submit"]');
    saveBtn.textContent = "Saving...";
    saveBtn.disabled = true;

    try {
      if (inputId.value !== "") {
        await updateMedicalRecord({ id: inputId.value, patientId, doctorId, date, symptoms, diagnosis, treatmentNotes, prescription });
        showToast("Record updated!", "success");
      } else {
        const recordId = await getNextMedicalRecordId();
        await createMedicalRecord({ id: recordId, patientId, doctorId, date, symptoms, diagnosis, treatmentNotes, prescription });
        showToast("Record added!", "success");
      }
      closeModal();
      await renderRecordsTable();
    } catch (err) {
      errorBox.textContent = "Database error.";
      errorBox.hidden = false;
    } finally {
      saveBtn.textContent = "Save Record";
      saveBtn.disabled = false;
    }
  });

  // VIEW LOGIC
  const btnCloseView = document.getElementById("btn-close-view");
  const btnCloseViewFooter = document.getElementById("btn-close-view-footer");
  function closeViewModal() { viewModal.classList.remove("is-open"); }
  btnCloseView.addEventListener("click", closeViewModal);
  btnCloseViewFooter.addEventListener("click", closeViewModal);
  viewModal.addEventListener("click", function(e) { if (e.target === viewModal) closeViewModal(); });

  // DELETE LOGIC
  const btnCloseDelete = document.getElementById("btn-close-delete");
  const btnCancelDelete = document.getElementById("btn-cancel-delete");
  const btnConfirmDelete = document.getElementById("btn-confirm-delete");
  let recordIdToDelete = null;

  function closeDeleteModal() { deleteModal.classList.remove("is-open"); }
  btnCloseDelete.addEventListener("click", closeDeleteModal);
  btnCancelDelete.addEventListener("click", closeDeleteModal);
  deleteModal.addEventListener("click", function(e) { if (e.target === deleteModal) closeDeleteModal(); });

  btnConfirmDelete.addEventListener("click", async function() {
    if (recordIdToDelete) {
      await deleteMedicalRecord(recordIdToDelete);
      closeDeleteModal();
      await renderRecordsTable();
      showToast("Record deleted.", "danger");
    }
  });

  document.getElementById("records-table-body").addEventListener("click", async function(e) {
    const btn = e.target.closest("button");
    if (!btn) return;

    const recordId = btn.dataset.id;
    const action = btn.dataset.action;
    const records = await getMedicalRecords();
    const record = records.find(r => r.id === recordId);

    if (action === "view" && record) {
      const patients = await getPatients();
      const doctors = await getDoctors();
      const pt = patients.find(p => p.id === record.patientId);
      const dr = doctors.find(d => d.id === record.doctorId);

      document.getElementById("view-header-info").textContent = `${pt ? pt.name : "Unknown"} seen by ${dr ? dr.name : "Unknown"} on ${record.date}`;
      document.getElementById("view-symptoms").textContent = record.symptoms || "None recorded";
      document.getElementById("view-diagnosis").textContent = record.diagnosis;
      document.getElementById("view-treatment").textContent = record.treatmentNotes || "None recorded";
      document.getElementById("view-prescription").textContent = record.prescription || "None recorded";
      
      viewModal.classList.add("is-open");
    }

    if (action === "edit" && record) {
      await populateDropdowns();
      inputId.value = record.id;
      inputPatient.value = record.patientId;
      inputDoctor.value = record.doctorId;
      inputDate.value = record.date;
      inputSymptoms.value = record.symptoms;
      inputDiagnosis.value = record.diagnosis;
      inputTreatment.value = record.treatmentNotes || "";
      inputPrescription.value = record.prescription || "";
      
      formTitle.textContent = "Edit Medical Record";
      errorBox.hidden = true;
      modal.classList.add("is-open");
    }

    if (action === "delete" && record) {
      recordIdToDelete = record.id;
      deleteModal.classList.add("is-open");
    }
  });
}

async function renderRecordsTable() {
  const [records, patients, doctors] = await Promise.all([
    getMedicalRecords(), getPatients(), getDoctors()
  ]);
  
  const searchTerm = document.getElementById("search-input").value.toLowerCase().trim();

  const filtered = records.filter(function(r) {
    const pt = patients.find(p => p.id === r.patientId);
    const ptName = pt ? pt.name.toLowerCase() : "";
    return ptName.includes(searchTerm) || r.diagnosis.toLowerCase().includes(searchTerm);
  });

  const tbody = document.getElementById("records-table-body");
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-center text-muted" style="padding: 32px;">No medical records found.</td></tr>`;
    return;
  }

  const sorted = [...filtered].sort((a, b) => b.date.localeCompare(a.date));

  tbody.innerHTML = sorted.map(function(r) {
    const pt = patients.find(p => p.id === r.patientId);
    const dr = doctors.find(d => d.id === r.doctorId);

    return `
      <tr>
        <td>${r.date}</td>
        <td>${pt ? escapeHtml(pt.name) : "Unknown"}</td>
        <td>${dr ? escapeHtml(dr.name) : "Unknown"}</td>
        <td>${escapeHtml(r.diagnosis)}</td>
        <td>
          <div class="action-btns">
            <button class="btn-icon" data-action="view" data-id="${r.id}" title="View">👁️</button>
            <button class="btn-icon" data-action="edit" data-id="${r.id}" title="Edit">✏️</button>
            <button class="btn-icon btn-icon--danger" data-action="delete" data-id="${r.id}" title="Delete">🗑️</button>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

initPage();