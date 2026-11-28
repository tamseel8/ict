/* =========================================================
   inventory.js — Inventory logic (Bulletproof)
   ========================================================= */

const session = requireAuth();

async function initPage() {
  if (!session) return;
  
  renderAppShell();
  
  const tbody = document.getElementById("inventory-table-body");
  if (tbody) tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted">Loading inventory...</td></tr>`;

  try {
    await renderInventoryTable();
    document.getElementById("search-input").addEventListener("input", renderInventoryTable);
    document.getElementById("stock-filter").addEventListener("change", renderInventoryTable);
    setupModals();
  } catch (error) {
    console.error("Inventory Page Error:", error);
    if (tbody) tbody.innerHTML = `<tr><td colspan="7" class="text-center" style="color: var(--danger);">Error loading inventory. Check the Console (F12).</td></tr>`;
    alert("Database Error: " + error.message);
  }
}

function setupModals() {
  const modal = document.getElementById("medicine-modal");
  const deleteModal = document.getElementById("delete-modal");
  
  const form = document.getElementById("medicine-form");
  const formTitle = document.getElementById("modal-title");
  const errorBox = document.getElementById("form-error");
  
  const inputId = document.getElementById("m-id");
  const inputName = document.getElementById("m-name");
  const inputStock = document.getElementById("m-stock");
  const inputReorder = document.getElementById("m-reorder");
  const inputPrice = document.getElementById("m-price");
  const inputExpiry = document.getElementById("m-expiry");

  const btnOpen = document.getElementById("btn-open-modal");
  const btnClose = document.getElementById("btn-close-modal");
  const btnCancel = document.getElementById("btn-cancel");

  btnOpen.addEventListener("click", function() {
    form.reset();
    inputId.value = "";
    formTitle.textContent = "Add Medicine";
    errorBox.hidden = true;
    const nextYear = new Date(); nextYear.setFullYear(nextYear.getFullYear() + 1);
    inputExpiry.value = getTodayStr(nextYear);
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
    const stock = parseInt(inputStock.value, 10);
    const reorderLevel = parseInt(inputReorder.value, 10);
    const price = parseFloat(inputPrice.value);
    const expiryDate = inputExpiry.value;

    if (!name || isNaN(stock) || isNaN(reorderLevel) || isNaN(price) || !expiryDate) {
      errorBox.textContent = "Please fill in all required fields correctly.";
      errorBox.hidden = false;
      return;
    }

    const saveBtn = form.querySelector('button[type="submit"]');
    saveBtn.textContent = "Saving...";
    saveBtn.disabled = true;

    try {
      if (inputId.value !== "") {
        await updateMedicine({ id: inputId.value, name, stock, reorderLevel, price, expiryDate });
        if(typeof showToast === 'function') showToast("Medicine updated!", "success");
      } else {
        const newId = await getNextMedicineId();
        await createMedicine({ id: newId, name, stock, reorderLevel, price, expiryDate });
        if(typeof showToast === 'function') showToast("Medicine added!", "success");
      }
      closeModal();
      await renderInventoryTable();
    } catch (err) {
      errorBox.textContent = "Database error: " + err.message;
      errorBox.hidden = false;
    } finally {
      saveBtn.textContent = "Save Medicine";
      saveBtn.disabled = false;
    }
  });

  const btnCloseDelete = document.getElementById("btn-close-delete");
  const btnCancelDelete = document.getElementById("btn-cancel-delete");
  const btnConfirmDelete = document.getElementById("btn-confirm-delete");
  let medIdToDelete = null;

  function closeDeleteModal() { deleteModal.classList.remove("is-open"); }
  btnCloseDelete.addEventListener("click", closeDeleteModal);
  btnCancelDelete.addEventListener("click", closeDeleteModal);
  deleteModal.addEventListener("click", function(e) { if (e.target === deleteModal) closeDeleteModal(); });

  btnConfirmDelete.addEventListener("click", async function() {
    if (medIdToDelete) {
      await deleteMedicine(medIdToDelete);
      closeDeleteModal();
      await renderInventoryTable();
      if(typeof showToast === 'function') showToast("Medicine deleted.", "danger");
    }
  });

  document.getElementById("inventory-table-body").addEventListener("click", async function(e) {
    const btn = e.target.closest("button");
    if (!btn) return;

    const medId = btn.dataset.id;
    const action = btn.dataset.action;
    const meds = await getMedicines();
    const med = meds.find(m => m.id === medId);

    if (action === "edit" && med) {
      inputId.value = med.id;
      inputName.value = med.name;
      inputStock.value = med.stock;
      inputReorder.value = med.reorderLevel;
      inputPrice.value = med.price;
      inputExpiry.value = med.expiryDate;
      
      formTitle.textContent = "Edit Medicine";
      errorBox.hidden = true;
      modal.classList.add("is-open");
    }

    if (action === "delete" && med) {
      medIdToDelete = med.id;
      document.getElementById("delete-med-name").textContent = med.name;
      deleteModal.classList.add("is-open");
    }
  });
}

async function renderInventoryTable() {
  const meds = await getMedicines();
  const todayStr = getTodayStr();
  
  const thirtyDays = new Date(); 
  thirtyDays.setDate(thirtyDays.getDate() + 30);
  const thirtyDaysStr = getTodayStr(thirtyDays);

  const searchTerm = document.getElementById("search-input").value.toLowerCase().trim();
  const filterValue = document.getElementById("stock-filter").value;

  const filtered = meds.filter(function(m) {
    const isLowStock = m.stock <= m.reorderLevel;
    const isExpired = m.expiryDate < todayStr;

    const matchesSearch = m.name.toLowerCase().includes(searchTerm);
    let matchesFilter = true;
    if (filterValue === "low") matchesFilter = isLowStock;
    if (filterValue === "expired") matchesFilter = isExpired;

    return matchesSearch && matchesFilter;
  });

  const tbody = document.getElementById("inventory-table-body");
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted" style="padding: 32px;">No medicines found.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(function(m) {
    const isLowStock = m.stock <= m.reorderLevel;
    const isExpired = m.expiryDate < todayStr;
    const isExpiringSoon = m.expiryDate >= todayStr && m.expiryDate <= thirtyDaysStr;

    let stockHtml = m.stock;
    if (isLowStock) stockHtml = `<span style="color: var(--danger); font-weight: bold;">${m.stock} (Low)</span>`;

    let expiryHtml = m.expiryDate;
    if (isExpired) {
      expiryHtml = `<span class="badge badge-danger">${m.expiryDate} (Expired)</span>`;
    } else if (isExpiringSoon) {
      expiryHtml = `<span class="badge badge-warning">${m.expiryDate} (Soon)</span>`;
    }

    return `
      <tr>
        <td><strong>${m.id}</strong></td>
        <td>${escapeHtml(m.name)}</td>
        <td>${stockHtml}</td>
        <td>${m.reorderLevel}</td>
        <td>$${m.price.toFixed(2)}</td>
        <td>${expiryHtml}</td>
        <td>
          <div class="action-btns">
            <button class="btn-icon" data-action="edit" data-id="${m.id}" title="Edit">✏️</button>
            <button class="btn-icon btn-icon--danger" data-action="delete" data-id="${m.id}" title="Delete">🗑️</button>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

initPage();