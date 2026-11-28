/* =========================================================
   staff.js — Doctors & Staff logic (Supabase Edition)
   ========================================================= */

const session = requireAuth();

async function initPage() {
  if (!session) return;
  renderAppShell();
  
  document.getElementById("staff-table-body").innerHTML = `<tr><td colspan="6" class="text-center text-muted">Loading staff...</td></tr>`;
  
  await renderStaffTable();
  
  document.getElementById("search-input").addEventListener("input", renderStaffTable);
  document.getElementById("role-filter").addEventListener("change", renderStaffTable);

  setupModals();
}

function setupModals() {
  const modal = document.getElementById("staff-modal");
  const deleteModal = document.getElementById("delete-modal");
  
  const form = document.getElementById("staff-form");
  const formTitle = document.getElementById("modal-title");
  const errorBox = document.getElementById("form-error");
  
  const inputId = document.getElementById("s-id");
  const inputOriginalRole = document.getElementById("s-original-role");
  const inputName = document.getElementById("s-name");
  const inputRole = document.getElementById("s-role");
  const inputSpec = document.getElementById("s-specialization");
  const inputPhone = document.getElementById("s-phone");
  const inputEmail = document.getElementById("s-email");
  const inputAvail = document.getElementById("s-availability");

  const btnOpen = document.getElementById("btn-open-modal");
  const btnClose = document.getElementById("btn-close-modal");
  const btnCancel = document.getElementById("btn-cancel");

  btnOpen.addEventListener("click", function() {
    form.reset();
    inputId.value = "";
    inputOriginalRole.value = "";
    formTitle.textContent = "Add Staff Member";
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

    const name = inputName.value.trim();
    const role = inputRole.value;
    const specialization = inputSpec.value.trim();
    const phone = inputPhone.value.trim();
    const email = inputEmail.value.trim();
    const availability = inputAvail.value.trim();

    if (!name || !role || !phone) {
      errorBox.textContent = "Please fill in all required fields marked with *.";
      errorBox.hidden = false;
      return;
    }

    const saveBtn = form.querySelector('button[type="submit"]');
    const originalText = saveBtn.textContent;
    saveBtn.textContent = "Saving...";
    saveBtn.disabled = true;

    try {
      if (inputId.value !== "") {
        let finalId = inputId.value;
        if (role !== inputOriginalRole.value) {
          finalId = await getNextStaffId(role);
        }
        await updateStaff({ id: finalId, name, role, specialization, phone, email, availability });
        showToast("Staff member updated!", "success");
      } else {
        const newId = await getNextStaffId(role);
        await createStaff({ id: newId, name, role, specialization, phone, email, availability });
        showToast("New staff member added!", "success");
      }

      closeModal();
      await renderStaffTable();
    } catch (error) {
      console.error(error);
      errorBox.textContent = "Database error. Please check console.";
      errorBox.hidden = false;
    } finally {
      saveBtn.textContent = originalText;
      saveBtn.disabled = false;
    }
  });

  const btnCloseDelete = document.getElementById("btn-close-delete");
  const btnCancelDelete = document.getElementById("btn-cancel-delete");
  const btnConfirmDelete = document.getElementById("btn-confirm-delete");
  let staffIdToDelete = null;

  function closeDeleteModal() { deleteModal.classList.remove("is-open"); }
  btnCloseDelete.addEventListener("click", closeDeleteModal);
  btnCancelDelete.addEventListener("click", closeDeleteModal);
  deleteModal.addEventListener("click", function(e) { if (e.target === deleteModal) closeDeleteModal(); });

  btnConfirmDelete.addEventListener("click", async function() {
    if (staffIdToDelete) {
      btnConfirmDelete.textContent = "Deleting...";
      btnConfirmDelete.disabled = true;
      
      await deleteStaff(staffIdToDelete);
      
      btnConfirmDelete.textContent = "Delete";
      btnConfirmDelete.disabled = false;
      closeDeleteModal();
      await renderStaffTable();
      showToast("Staff member deleted.", "danger");
    }
  });

  document.getElementById("staff-table-body").addEventListener("click", async function(e) {
    const btn = e.target.closest("button");
    if (!btn) return;

    const staffId = btn.dataset.id;
    const action = btn.dataset.action;
    
    // Fetch fresh data to find the member
    const staff = await getStaff();
    const member = staff.find(s => s.id === staffId);

    if (action === "edit" && member) {
      inputId.value = member.id;
      inputOriginalRole.value = member.role;
      inputName.value = member.name;
      inputRole.value = member.role;
      inputSpec.value = member.specialization || "";
      inputPhone.value = member.phone;
      inputEmail.value = member.email || "";
      inputAvail.value = member.availability || "";
      
      formTitle.textContent = "Edit Staff Member";
      errorBox.hidden = true;
      modal.classList.add("is-open");
    }

    if (action === "delete" && member) {
      staffIdToDelete = member.id;
      document.getElementById("delete-staff-name").textContent = member.name;
      deleteModal.classList.add("is-open");
    }
  });
}

async function renderStaffTable() {
  const staff = await getStaff();
  
  const searchTerm = document.getElementById("search-input").value.toLowerCase().trim();
  const roleValue = document.getElementById("role-filter").value;

  const filtered = staff.filter(function(s) {
    const matchesSearch = s.name.toLowerCase().includes(searchTerm) || (s.specialization && s.specialization.toLowerCase().includes(searchTerm));
    const matchesRole = roleValue === "" || s.role === roleValue;
    return matchesSearch && matchesRole;
  });

  const tbody = document.getElementById("staff-table-body");
  if (!tbody) return;

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted" style="padding: 32px;">No staff members found.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(function(s) {
    let badgeClass = "badge-info";
    if (s.role === "doctor") badgeClass = "badge-success";
    if (s.role === "admin") badgeClass = "badge-warning";

    return `
      <tr>
        <td><strong>${s.id}</strong></td>
        <td>${escapeHtml(s.name)}</td>
        <td><span class="badge ${badgeClass}">${s.role}</span></td>
        <td>${s.specialization ? escapeHtml(s.specialization) : '<span class="text-muted">—</span>'}</td>
        <td>
          ${escapeHtml(s.phone)}<br>
          <span class="text-muted" style="font-size: 12px;">${s.email ? escapeHtml(s.email) : ""}</span>
        </td>
        <td>
          <div class="action-btns">
            <button class="btn-icon" data-action="edit" data-id="${s.id}" title="Edit">✏️</button>
            <button class="btn-icon btn-icon--danger" data-action="delete" data-id="${s.id}" title="Delete">🗑️</button>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

initPage();