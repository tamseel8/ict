/* =========================================================
   patients.js — Patient Directory logic (Supabase Edition)
   ========================================================= */

const session = requireAuth();

// Wrap in an async function so we can use 'await'
async function initPage() {
  if (!session) return;
  
  renderAppShell();
  
  // Show loading state
  document.getElementById("patients-table-body").innerHTML = `<tr><td colspan="7" class="text-center text-muted">Loading patients from cloud...</td></tr>`;

  // Wait for the table to render
  await renderPatientTable();
  
  // Wire up search and filter
  document.getElementById("search-input").addEventListener("input", renderPatientTable);
  document.getElementById("gender-filter").addEventListener("change", renderPatientTable);

  setupModals();
}

/** Sets up all the interactions for the modals */
function setupModals() {
  const modal = document.getElementById("patient-modal");
  const deleteModal = document.getElementById("delete-modal");
  
  const form = document.getElementById("patient-form");
  const formTitle = document.getElementById("modal-title");
  const errorBox = document.getElementById("form-error");
  const inputId = document.getElementById("p-id");
  const inputName = document.getElementById("p-name");
  const inputAge = document.getElementById("p-age");
  const inputGender = document.getElementById("p-gender");
  const inputPhone = document.getElementById("p-phone");
  const inputAddress = document.getElementById("p-address");

  const btnOpen = document.getElementById("btn-open-modal");
  const btnClose = document.getElementById("btn-close-modal");
  const btnCancel = document.getElementById("btn-cancel");

  btnOpen.addEventListener("click", function() {
    form.reset();
    inputId.value = ""; 
    formTitle.textContent = "Register New Patient";
    errorBox.hidden = true;
    modal.classList.add("is-open");
  });

  function closeModal() { modal.classList.remove("is-open"); }
  btnClose.addEventListener("click", closeModal);
  btnCancel.addEventListener("click", closeModal);
  modal.addEventListener("click", function(e) { if (e.target === modal) closeModal(); });

  // Handle form submit
    // Handle form submit
  form.addEventListener("submit", async function(e) {
    e.preventDefault();
    errorBox.hidden = true;

    const name = inputName.value.trim();
    const age = inputAge.value;
    const gender = inputGender.value;
    const phone = inputPhone.value.trim();
    const address = inputAddress.value.trim();

    if (!name || !age || !gender || !phone) {
      errorBox.textContent = "Please fill in all required fields marked with *.";
      errorBox.hidden = false;
      return;
    }

    // Disable save button to prevent double-clicks while talking to the DB
    const saveBtn = form.querySelector('button[type="submit"]');
    const originalText = saveBtn.textContent;
    saveBtn.textContent = "Saving...";
    saveBtn.disabled = true;

    // TRY...CATCH block guarantees the button resets even if it fails
    try {
      if (inputId.value !== "") {
        await updatePatient({
          id: inputId.value, name: name, age: parseInt(age, 10), gender: gender, phone: phone, address: address
        });
        showToast("Patient updated successfully!", "success");
      } else {
        const newId = await getNextPatientId();
        await createPatient({
          id: newId, name: name, age: parseInt(age, 10), gender: gender, phone: phone, address: address
        });
        showToast("New patient registered!", "success");
      }

      closeModal();
      await renderPatientTable();

    } catch (error) {
      // If anything breaks, we catch it here!
      console.error("Save failed:", error);
      alert("Failed to connect to the database: " + error.message);
    } finally {
      // This ALWAYS runs, resetting the button no matter what
      saveBtn.textContent = originalText;
      saveBtn.disabled = false;
    }
  });

  // --- DELETE MODAL LOGIC ---
  const btnCloseDelete = document.getElementById("btn-close-delete");
  const btnCancelDelete = document.getElementById("btn-cancel-delete");
  const btnConfirmDelete = document.getElementById("btn-confirm-delete");
  let patientIdToDelete = null;

  function closeDeleteModal() { deleteModal.classList.remove("is-open"); }
  btnCloseDelete.addEventListener("click", closeDeleteModal);
  btnCancelDelete.addEventListener("click", closeDeleteModal);
  deleteModal.addEventListener("click", function(e) { if (e.target === deleteModal) closeDeleteModal(); });

  btnConfirmDelete.addEventListener("click", async function() {
    if (patientIdToDelete) {
      btnConfirmDelete.textContent = "Deleting...";
      btnConfirmDelete.disabled = true;
      
      await deletePatient(patientIdToDelete);
      
      btnConfirmDelete.textContent = "Delete Patient";
      btnConfirmDelete.disabled = false;
      
      closeDeleteModal();
      await renderPatientTable();
      showToast("Patient deleted.", "danger");
    }
  });

  // Event Delegation for Table Buttons
  document.getElementById("patients-table-body").addEventListener("click", function(e) {
    const btn = e.target.closest("button");
    if (!btn) return; 

    const patientId = btn.dataset.id;
    const action = btn.dataset.action;
    
    // Find the patient in the DOM data (we'll store it temporarily)
    const patients = window.currentPatientsList || []; 
    const patient = patients.find(p => p.id === patientId);

    if (action === "edit" && patient) {
      inputId.value = patient.id;
      inputName.value = patient.name;
      inputAge.value = patient.age;
      inputGender.value = patient.gender;
      inputPhone.value = patient.phone;
      inputAddress.value = patient.address || "";
      
      formTitle.textContent = "Edit Patient Details";
      errorBox.hidden = true;
      modal.classList.add("is-open");
    }

    if (action === "delete" && patient) {
      patientIdToDelete = patient.id;
      document.getElementById("delete-patient-name").textContent = patient.name;
      deleteModal.classList.add("is-open");
    }
  });
}

// Make the render function async
async function renderPatientTable() {
  const patients = await getPatients();
  
  // Save to window so the edit/delete buttons can access the full object
  window.currentPatientsList = patients; 

  const searchTerm = document.getElementById("search-input").value.toLowerCase().trim();
  const genderValue = document.getElementById("gender-filter").value;

  const filteredPatients = patients.filter(function(pt) {
    const matchesSearch = 
      pt.name.toLowerCase().includes(searchTerm) ||
      pt.id.toLowerCase().includes(searchTerm) ||
      pt.phone.includes(searchTerm);
    const matchesGender = genderValue === "" || pt.gender === genderValue;
    return matchesSearch && matchesGender;
  });

  const tbody = document.getElementById("patients-table-body");
  if (!tbody) return;

  if (filteredPatients.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="text-center text-muted" style="padding: 32px;">
          No patients found.
        </td>
      </tr>
    `;
    return;
  }

  // Sort by newest first (assuming IDs increment)
  const sortedPatients = [...filteredPatients].sort((a, b) => b.id.localeCompare(a.id));

  tbody.innerHTML = sortedPatients.map(function(pt) {
    return `
      <tr>
        <td><strong>${pt.id}</strong></td>
        <td>${escapeHtml(pt.name)}</td>
        <td>${pt.age}</td>
        <td>${pt.gender}</td>
        <td>${escapeHtml(pt.phone)}</td>
        <td>${pt.createdAt ? pt.createdAt.split('T')[0] : pt.created_at.split('T')[0]}</td>
        <td>
          <div class="action-btns">
            <button class="btn-icon" data-action="edit" data-id="${pt.id}" title="Edit">
              ✏️
            </button>
            <button class="btn-icon btn-icon--danger" data-action="delete" data-id="${pt.id}" title="Delete">
              🗑️
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

// Start the app
initPage();