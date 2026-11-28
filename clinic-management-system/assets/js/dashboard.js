const session = requireAuth();

async function initDashboard() {
  if (!session) return;
  
  renderAppShell(); // Draw the sidebar immediately
  
  document.getElementById("stat-grid").innerHTML = `<p class="text-muted">Loading stats...</p>`;
  document.getElementById("appointments-table-body").innerHTML = `<tr><td colspan="4" class="text-center text-muted">Loading...</td></tr>`;
  document.getElementById("patients-table-body").innerHTML = `<tr><td colspan="4" class="text-center text-muted">Loading...</td></tr>`;

  try {
    const stats = await getDashboardStats();
    const appointments = await getAppointments();
    const patients = await getPatients();
    const doctors = await getDoctors();

    renderStatCards(stats);
    renderTodayAppointments(appointments, patients, doctors);
    renderRecentPatients(patients);
  } catch (error) {
    console.error("Dashboard Error:", error);
    document.getElementById("stat-grid").innerHTML = `<div class="alert alert-danger">Error loading dashboard. Check console.</div>`;
  }
}

function renderStatCards(stats) {
  document.getElementById("stat-grid").innerHTML = `
    <div class="stat-card">
      <span class="stat-card__label">Total Patients</span>
      <span class="stat-card__value">${stats.totalPatients}</span>
    </div>
    <div class="stat-card">
      <span class="stat-card__label">Appointments Today</span>
      <span class="stat-card__value">${stats.todaysAppointments}</span>
    </div>
    <div class="stat-card">
      <span class="stat-card__label">Total Doctors</span>
      <span class="stat-card__value">${stats.totalDoctors}</span>
    </div>
    <div class="stat-card">
      <span class="stat-card__label">Monthly Revenue</span>
      <span class="stat-card__value">$${stats.monthlyRevenue.toFixed(2)}</span>
    </div>
    <div class="stat-card ${stats.lowStockCount > 0 ? 'stat-card--alert' : ''}">
      <span class="stat-card__label">Low-Stock Alerts</span>
      <span class="stat-card__value">${stats.lowStockCount}</span>
    </div>
  `;
}

function renderTodayAppointments(appointments, patients, doctors) {
  const todayStr = getTodayStr();
  const todayAppts = appointments.filter(a => a.date === todayStr).sort((a, b) => a.time.localeCompare(b.time));
  const tbody = document.getElementById("appointments-table-body");

  if (todayAppts.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="text-center text-muted">No appointments scheduled for today.</td></tr>`;
    return;
  }

  tbody.innerHTML = todayAppts.map(appt => {
    const pt = patients.find(p => p.id === appt.patientId);
    const dr = doctors.find(d => d.id === appt.doctorId);
    const badgeClass = appt.status === "Completed" ? "badge-success" : (appt.status === "Scheduled" ? "badge-info" : "badge-warning");
    
    return `
      <tr>
        <td>${appt.time}</td>
        <td>${pt ? escapeHtml(pt.name) : "Unknown"}</td>
        <td>${dr ? escapeHtml(dr.name) : "Unknown"}</td>
        <td><span class="badge ${badgeClass}">${appt.status}</span></td>
      </tr>
    `;
  }).join("");
}

function renderRecentPatients(patients) {
  const recent = [...patients].slice(0, 5);
  const tbody = document.getElementById("patients-table-body");

  if (recent.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="text-center text-muted">No patients registered yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = recent.map(pt => `
    <tr>
      <td>${pt.id}</td>
      <td>${escapeHtml(pt.name)}</td>
      <td>${pt.age || "—"}</td>
      <td>${escapeHtml(pt.phone)}</td>
    </tr>
  `).join("");
}

initDashboard();