const session = requireAuth();

async function initReports() {
  if (!session) return;
  renderAppShell();
  
  document.getElementById("summary-grid").innerHTML = `<p class="text-muted">Loading reports...</p>`;

  try {
    const [invoices, appointments, medicines, patients, doctors] = await Promise.all([
      getInvoices(), getAppointments(), getMedicines(), getPatients(), getDoctors()
    ]);

    renderSummaryCards(invoices, appointments, medicines);
    renderAppointmentChart(appointments);
    renderPatientChart(patients);
    renderTopDoctors(appointments, doctors);
  } catch (error) {
    console.error("Reports Error:", error);
    document.getElementById("summary-grid").innerHTML = `<div class="alert alert-danger">Error loading reports. Check console (F12).</div>`;
  }
}

function renderSummaryCards(invoices, appointments, medicines) {
  const totalRevenue = invoices.reduce((sum, inv) => sum + inv.amountPaid, 0);
  const totalAppts = appointments.length;
  const inventoryValue = medicines.reduce((sum, m) => sum + (m.stock * m.price), 0);

  document.getElementById("summary-grid").innerHTML = `
    <div class="summary-card">
      <h4>Total Revenue Collected</h4>
      <div class="value">$${totalRevenue.toFixed(2)}</div>
    </div>
    <div class="summary-card">
      <h4>Total Appointments</h4>
      <div class="value">${totalAppts}</div>
    </div>
    <div class="summary-card">
      <h4>Inventory Value</h4>
      <div class="value">$${inventoryValue.toFixed(2)}</div>
    </div>
  `;
}

function renderAppointmentChart(appointments) {
  const counts = { Scheduled: 0, Completed: 0, Cancelled: 0 };
  appointments.forEach(a => {
    const status = a.status || "Scheduled";
    if (counts[status] !== undefined) counts[status]++;
    else counts["Scheduled"]++;
  });

  const maxCount = Math.max(...Object.values(counts), 1); 
  const chart = document.getElementById("appointment-chart");
  
  chart.innerHTML = Object.keys(counts).map(status => {
    const count = counts[status];
    const heightPct = (count / maxCount) * 100;
    let colorClass = "bar";
    if (status === "Completed") colorClass += " bar--success";
    if (status === "Scheduled") colorClass += " bar--warning";
    if (status === "Cancelled") colorClass += " bar--danger";

    return `
      <div class="bar-col">
        <div class="${colorClass}" style="height: ${heightPct}%;">
          <span class="bar-value">${count}</span>
        </div>
        <span class="bar-label">${status}</span>
      </div>
    `;
  }).join("");
}

function renderPatientChart(patients) {
  const monthCounts = {};
  patients.forEach(p => {
    const dateStr = p.createdAt || p.created_at;
    const month = dateStr ? dateStr.substring(0, 7) : "Unknown";
    monthCounts[month] = (monthCounts[month] || 0) + 1;
  });

  const sortedMonths = Object.keys(monthCounts).sort();
  const maxCount = Math.max(...Object.values(monthCounts), 1);
  const chart = document.getElementById("patient-chart");
  
  if (sortedMonths.length === 0) {
    chart.innerHTML = `<p class="text-muted text-center" style="width:100%;">No patient data available.</p>`;
    return;
  }

  chart.innerHTML = sortedMonths.map(month => {
    const count = monthCounts[month];
    const heightPct = (count / maxCount) * 100;
    let monthLabel = month;
    if (month !== "Unknown") {
      const dateObj = new Date(month + "-01");
      monthLabel = dateObj.toLocaleString('default', { month: 'short', year: 'numeric' });
    }

    return `
      <div class="bar-col">
        <div class="bar" style="height: ${heightPct}%;">
          <span class="bar-value">${count}</span>
        </div>
        <span class="bar-label">${monthLabel}</span>
      </div>
    `;
  }).join("");
}

function renderTopDoctors(appointments, doctors) {
  const docStats = {};
  appointments.filter(a => a.status === "Completed").forEach(a => {
    docStats[a.doctorId] = (docStats[a.doctorId] || 0) + 1;
  });

  const topDocs = Object.keys(docStats).map(docId => {
    const doc = doctors.find(d => d.id === docId);
    return { name: doc ? doc.name : "Unknown", spec: doc ? doc.specialization : "—", count: docStats[docId] };
  }).sort((a, b) => b.count - a.count).slice(0, 5);

  const tbody = document.getElementById("top-doctors-body");
  
  if (topDocs.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="text-center text-muted">No completed appointments yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = topDocs.map((doc, index) => `
    <tr>
      <td><strong>#${index + 1}</strong></td>
      <td>${escapeHtml(doc.name)}</td>
      <td>${escapeHtml(doc.spec)}</td>
      <td><span class="badge badge-success">${doc.count} Completed</span></td>
    </tr>
  `).join("");
}

initReports();