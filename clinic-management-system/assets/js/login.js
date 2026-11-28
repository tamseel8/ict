/* =========================================================
   login.js — Staff & Patient Authentication
   ========================================================= */

// 1. If already logged in, redirect based on role
// 1. If already logged in, redirect based on role
const existingSession = getSession();
if (existingSession) {
  window.location.href = existingSession.role === 'patient' ? 'patient-portal.html' : 'dashboard.html';
}

// 2. Tab Switching Logic
document.querySelectorAll('.auth-tab').forEach(tab => {
  tab.addEventListener('click', function() {
    document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('is-active'));
    this.classList.add('is-active');
    
    const target = this.dataset.target;
    if (target === 'staff') {
      document.getElementById('staff-section').classList.remove('hidden');
      document.getElementById('patient-section').classList.add('hidden');
    } else {
      document.getElementById('staff-section').classList.add('hidden');
      document.getElementById('patient-section').classList.remove('hidden');
    }
  });
});

// 3. Staff Login (Your updated Gmail)
const DEMO_USERS = [
  { email: "tamseelasif8@gmail.com", password: "admin123", name: "Tamseel asif", role: "admin" },
  { email: "front.desk@clinic.example", password: "desk123", name: "Chidi Okafor", role: "receptionist" },
  { email: "dr.adeyemi@clinic.example", password: "doctor123", name: "Dr. Tunde Adeyemi", role: "doctor" }
];

document.getElementById("login-form").addEventListener("submit", function(e) {
  e.preventDefault();
  const email = document.getElementById("email").value.trim().toLowerCase();
  const password = document.getElementById("password").value;
  const alertBox = document.getElementById("login-alert");

  const user = DEMO_USERS.find(u => u.email === email && u.password === password);
  if (!user) {
    alertBox.hidden = false;
    return;
  }

  localStorage.setItem("clinicUser", JSON.stringify({
    name: user.name, email: user.email, role: user.role
  }));
  window.location.href = "dashboard.html";
});

// 4. Patient Login / Registration
const patientAlert = document.getElementById("patient-alert");

document.getElementById("btn-patient-continue").addEventListener("click", async function() {
  const phone = document.getElementById("p-phone-login").value.trim();
  if (!phone) return;

  this.textContent = "Checking...";
  this.disabled = true;
  patientAlert.hidden = true;

  try {
    const patients = await getPatients();
    const patient = patients.find(p => p.phone === phone);

    if (patient) {
      // Patient exists, log them in
      localStorage.setItem("clinicUser", JSON.stringify({
        id: patient.id, name: patient.name, role: "patient"
      }));
      window.location.href = "patient-portal.html";
    } else {
      // Patient doesn't exist, show registration fields
      document.getElementById("patient-register-fields").classList.remove("hidden");
      this.classList.add("hidden");
    }
  } catch (err) {
    patientAlert.textContent = "Error connecting to database.";
    patientAlert.hidden = false;
    this.textContent = "Continue";
    this.disabled = false;
  }
});

document.getElementById("btn-patient-register").addEventListener("click", async function() {
  const phone = document.getElementById("p-phone-login").value.trim();
  const name = document.getElementById("p-reg-name").value.trim();
  const age = document.getElementById("p-reg-age").value;
  const gender = document.getElementById("p-reg-gender").value;
  const address = document.getElementById("p-reg-address").value.trim();

  if (!name) {
    patientAlert.textContent = "Please enter your full name.";
    patientAlert.hidden = false;
    return;
  }

  this.textContent = "Registering...";
  this.disabled = true;
  patientAlert.hidden = true;

  try {
    const newId = await getNextPatientId();
    await createPatient({
      id: newId, name, age: parseInt(age) || 0, gender, phone, address
    });

    localStorage.setItem("clinicUser", JSON.stringify({
      id: newId, name: name, role: "patient"
    }));
    window.location.href = "patient-portal.html";
  } catch (err) {
    patientAlert.textContent = "Registration failed. Please try again.";
    patientAlert.hidden = false;
    this.textContent = "Register & Login";
    this.disabled = false;
  }
});