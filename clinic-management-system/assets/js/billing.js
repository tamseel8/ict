/* =========================================================
   billing.js — Billing & Invoices logic (Bulletproof)
   ========================================================= */

const session = requireAuth();

async function initPage() {
  if (!session) return;
  
  // 1. Render the shell FIRST so the sidebar always appears
  renderAppShell();
  
  const tbody = document.getElementById("billing-table-body");
  if (tbody) tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted">Loading invoices...</td></tr>`;

  try {
    // 2. Fetch data
    await renderBillingTable();
    
    // 3. Setup interactions
    document.getElementById("search-input").addEventListener("input", renderBillingTable);
    document.getElementById("status-filter").addEventListener("change", renderBillingTable);
    setupModals();
  } catch (error) {
    console.error("Billing Page Error:", error);
    if (tbody) tbody.innerHTML = `<tr><td colspan="8" class="text-center" style="color: var(--danger);">Error loading invoices. Check the Console (F12).</td></tr>`;
    alert("Database Error: " + error.message);
  }
}

function setupModals() {
  const modal = document.getElementById("invoice-modal");
  const form = document.getElementById("invoice-form");
  const errorBox = document.getElementById("form-error");
  const btnOpen = document.getElementById("btn-open-modal");
  const btnClose = document.getElementById("btn-close-modal");
  const btnCancel = document.getElementById("btn-cancel");
  
  const inputPatient = document.getElementById("i-patient");
  const inputConsult = document.getElementById("i-consult");
  const inputOther = document.getElementById("i-other");
  const totalDisplay = document.getElementById("i-total-display");

  async function populatePatients() {
    const patients = await getPatients();
    inputPatient.innerHTML = '<option value="">Select a patient...</option>' + 
      patients.map(p => `<option value="${p.id}">${escapeHtml(p.name)} (${p.id})</option>`).join("");
  }

  function updateTotal() {
    const consult = parseFloat(inputConsult.value) || 0;
    const other = parseFloat(inputOther.value) || 0;
    totalDisplay.textContent = "$" + (consult + other).toFixed(2);
  }
  inputConsult.addEventListener("input", updateTotal);
  inputOther.addEventListener("input", updateTotal);

  btnOpen.addEventListener("click", async function() {
    form.reset();
    await populatePatients();
    updateTotal();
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
    const consult = parseFloat(inputConsult.value) || 0;
    const other = parseFloat(inputOther.value) || 0;
    const total = consult + other;

    if (!patientId || total <= 0) {
      errorBox.textContent = "Please select a patient and ensure the total is greater than $0.";
      errorBox.hidden = false;
      return;
    }

    const saveBtn = form.querySelector('button[type="submit"]');
    saveBtn.textContent = "Creating...";
    saveBtn.disabled = true;

    try {
      const invId = await getNextInvoiceId();
      await createInvoice({ id: invId, patientId, date: getTodayStr(), totalAmount: total, amountPaid: 0 });
      if(typeof showToast === 'function') showToast("Invoice created!", "success");
      closeModal();
      await renderBillingTable();
    } catch (err) {
      errorBox.textContent = "Database error: " + err.message;
      errorBox.hidden = false;
    } finally {
      saveBtn.textContent = "Generate Invoice";
      saveBtn.disabled = false;
    }
  });

  // PAYMENT MODAL
  const paymentModal = document.getElementById("payment-modal");
  const paymentForm = document.getElementById("payment-form");
  const paymentError = document.getElementById("payment-error");
  const btnClosePayment = document.getElementById("btn-close-payment");
  const btnCancelPayment = document.getElementById("btn-cancel-payment");
  
  const inputPayId = document.getElementById("p-invoice-id");
  const inputPayAmount = document.getElementById("p-amount");
  const displayBalance = document.getElementById("p-balance");
  const displayPatient = document.getElementById("p-patient-name");
  let currentBalance = 0;

  function closePaymentModal() { paymentModal.classList.remove("is-open"); }
  btnClosePayment.addEventListener("click", closePaymentModal);
  btnCancelPayment.addEventListener("click", closePaymentModal);
  paymentModal.addEventListener("click", function(e) { if (e.target === paymentModal) closePaymentModal(); });

  paymentForm.addEventListener("submit", async function(e) {
    e.preventDefault();
    paymentError.hidden = true;
    
    const amount = parseFloat(inputPayAmount.value);
    
    if (isNaN(amount) || amount <= 0) {
      paymentError.textContent = "Please enter a valid payment amount.";
      paymentError.hidden = false;
      return;
    }
    if (amount > currentBalance) {
      paymentError.textContent = "Payment cannot exceed balance.";
      paymentError.hidden = false;
      return;
    }

    const saveBtn = paymentForm.querySelector('button[type="submit"]');
    saveBtn.textContent = "Processing...";
    saveBtn.disabled = true;

    try {
      await recordPayment(inputPayId.value, amount);
      closePaymentModal();
      await renderBillingTable();
      if(typeof showToast === 'function') showToast("Payment recorded!", "success");
    } catch (err) {
      paymentError.textContent = "Payment failed: " + err.message;
      paymentError.hidden = false;
    } finally {
      saveBtn.textContent = "Confirm Payment";
      saveBtn.disabled = false;
    }
  });

  // DELETE MODAL
  const deleteModal = document.getElementById("delete-modal");
  const btnCloseDelete = document.getElementById("btn-close-delete");
  const btnCancelDelete = document.getElementById("btn-cancel-delete");
  const btnConfirmDelete = document.getElementById("btn-confirm-delete");
  let invoiceIdToDelete = null;

  function closeDeleteModal() { deleteModal.classList.remove("is-open"); }
  btnCloseDelete.addEventListener("click", closeDeleteModal);
  btnCancelDelete.addEventListener("click", closeDeleteModal);
  deleteModal.addEventListener("click", function(e) { if (e.target === deleteModal) closeDeleteModal(); });

  btnConfirmDelete.addEventListener("click", async function() {
    if (invoiceIdToDelete) {
      await deleteInvoice(invoiceIdToDelete);
      closeDeleteModal();
      await renderBillingTable();
      if(typeof showToast === 'function') showToast("Invoice deleted.", "danger");
    }
  });

  document.getElementById("billing-table-body").addEventListener("click", async function(e) {
    const btn = e.target.closest("button");
    if (!btn) return;

    const invId = btn.dataset.id;
    const action = btn.dataset.action;
    
    const invoices = await getInvoices();
    const invoice = invoices.find(i => i.id === invId);
    if (!invoice) return;

    const patients = await getPatients();
    const pt = patients.find(p => p.id === invoice.patientId);

    if (action === "pay") {
      currentBalance = invoice.totalAmount - invoice.amountPaid;
      inputPayId.value = invoice.id;
      displayPatient.textContent = pt ? pt.name : "Unknown";
      displayBalance.textContent = "$" + currentBalance.toFixed(2);
      inputPayAmount.value = currentBalance.toFixed(2); 
      inputPayAmount.max = currentBalance;
      paymentError.hidden = true;
      paymentModal.classList.add("is-open");
    }

    if (action === "delete") {
      invoiceIdToDelete = invoice.id;
      deleteModal.classList.add("is-open");
    }
  });
}

async function renderBillingTable() {
  const [invoices, patients] = await Promise.all([getInvoices(), getPatients()]);
  
  const searchTerm = document.getElementById("search-input").value.toLowerCase().trim();
  const statusValue = document.getElementById("status-filter").value;

  const filtered = invoices.filter(function(inv) {
    const pt = patients.find(p => p.id === inv.patientId);
    const ptName = pt ? pt.name.toLowerCase() : "";
    const status = getInvoiceStatus(inv);

    const matchesSearch = ptName.includes(searchTerm) || inv.id.toLowerCase().includes(searchTerm);
    const matchesStatus = statusValue === "" || status === statusValue;
    return matchesSearch && matchesStatus;
  });

  const tbody = document.getElementById("billing-table-body");
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted" style="padding: 32px;">No invoices found.</td></tr>`;
    return;
  }

  const sorted = [...filtered].sort((a, b) => b.id.localeCompare(a.id));

  tbody.innerHTML = sorted.map(function(inv) {
    const pt = patients.find(p => p.id === inv.patientId);
    const status = getInvoiceStatus(inv);
    const balance = inv.totalAmount - inv.amountPaid;
    
    let badgeClass = "badge-danger";
    if (status === "Paid") badgeClass = "badge-success";
    if (status === "Partial") badgeClass = "badge-warning";

    const payButton = status !== "Paid" 
      ? `<button class="btn-icon" data-action="pay" data-id="${inv.id}" title="Record Payment" style="color:var(--teal-600)">💵</button>` 
      : "";

    return `
      <tr>
        <td><strong>${inv.id}</strong></td>
        <td>${inv.date}</td>
        <td>${pt ? escapeHtml(pt.name) : "Unknown"}</td>
        <td>$${inv.totalAmount.toFixed(2)}</td>
        <td style="color: var(--success); font-weight:600;">$${inv.amountPaid.toFixed(2)}</td>
        <td style="color: ${balance > 0 ? 'var(--danger)' : 'var(--gray-500)'}; font-weight:600;">$${balance.toFixed(2)}</td>
        <td><span class="badge ${badgeClass}">${status}</span></td>
        <td>
          <div class="action-btns">
            ${payButton}
            <button class="btn-icon btn-icon--danger" data-action="delete" data-id="${inv.id}" title="Delete">🗑️</button>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

initPage();