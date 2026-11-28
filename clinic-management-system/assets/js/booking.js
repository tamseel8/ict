/* =========================================================
   booking.js — Public Appointment Booking
   ========================================================= */

const TIME_SLOTS = [
  "09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00",
  "14:00", "14:30", "15:00", "15:30", "16:00", "16:30"
];

let selectedTime = null;

async function initBookingPage() {
  // 1. Populate Doctors Dropdown
  const doctors = await getDoctors();
  const docSelect = document.getElementById("b-doctor");
  docSelect.innerHTML = '<option value="">Choose a doctor...</option>' + 
    doctors.map(d => `<option value="${d.id}">${escapeHtml(d.name)} - ${escapeHtml(d.specialization)}</option>`).join("");

  // 2. Set min date to today
  const dateInput = document.getElementById("b-date");
  dateInput.min = getTodayStr();

  // 3. Listen for changes to load available slots
  docSelect.addEventListener("change", loadAvailableSlots);
  dateInput.addEventListener("change", loadAvailableSlots);

  // 4. Handle Form Submit
  document.getElementById("booking-form").addEventListener("submit", handleBooking);
}

async function loadAvailableSlots() {
  const doctorId = document.getElementById("b-doctor").value;
  const date = document.getElementById("b-date").value;
  const container = document.getElementById("time-slots-container");
  const grid = document.getElementById("time-grid");

  selectedTime = null; // Reset selection

  if (!doctorId || !date) {
    container.hidden = true;
    return;
  }

  container.hidden = false;
  grid.innerHTML = `<span class="text-muted" style="font-size:12px;">Loading availability...</span>`;

  // Fetch all appointments to check for conflicts
  const allAppts = await getAppointments();
  
  // Find booked times for this doctor on this date
  const bookedTimes = allAppts
    .filter(a => a.doctorId === doctorId && a.date === date && a.status !== "Cancelled")
    .map(a => a.time);

  // Render the slots
  grid.innerHTML = TIME_SLOTS.map(time => {
    const isBooked = bookedTimes.includes(time);
    const disabledClass = isBooked ? "disabled" : "";
    
    return `<div class="time-slot ${disabledClass}" data-time="${time}">${time}</div>`;
  }).join("");

  // Add click listeners to the slots
  document.querySelectorAll(".time-slot:not(.disabled)").forEach(slot => {
    slot.addEventListener("click", function() {
      // Remove selected class from all
      document.querySelectorAll(".time-slot").forEach(s => s.classList.remove("selected"));
      // Add to clicked
      this.classList.add("selected");
      selectedTime = this.dataset.time;
    });
  });
}

async function handleBooking(e) {
  e.preventDefault();
  const errorBox = document.getElementById("form-error");
  errorBox.hidden = true;

  const name = document.getElementById("b-name").value.trim();
  const phone = document.getElementById("b-phone").value.trim();
  const doctorId = document.getElementById("b-doctor").value;
  const date = document.getElementById("b-date").value;
  const reason = document.getElementById("b-reason").value.trim();

  if (!selectedTime) {
    errorBox.textContent = "Please select an available time slot.";
    errorBox.hidden = false;
    return;
  }

  const btn = e.target.querySelector('button[type="submit"]');
  btn.textContent = "Booking...";
  btn.disabled = true;

  try {
    // 1. Check if patient exists by phone number
    const patients = await getPatients();
    let patient = patients.find(p => p.phone === phone);

    if (!patient) {
      // Create new patient
      const newId = await getNextPatientId();
      await createPatient({
        id: newId, name: name, age: null, gender: "Unknown", phone: phone, address: ""
      });
      patient = { id: newId, name: name };
    }

    // 2. Create the appointment
    const apptId = await getNextAppointmentId();
    await createAppointment({
      id: apptId,
      patientId: patient.id,
      doctorId: doctorId,
      date: date,
      time: selectedTime,
      reason: reason,
      status: "Scheduled"
    });

    // 3. Show Success Screen
    document.getElementById("booking-form").hidden = true;
    document.getElementById("success-message").hidden = false;
    
    // NEW: Save the patient's session so they can access the portal immediately
    localStorage.setItem("clinicUser", JSON.stringify({
      id: patient.id, name: patient.name, role: "patient"
    }));
    
    // NEW: Show the "View My Portal" button
    

    const doctorName = document.getElementById("b-doctor").options[document.getElementById("b-doctor").selectedIndex].text;
    document.getElementById("success-doc-name").textContent = doctorName;
    document.getElementById("success-date-time").textContent = `${date} at ${selectedTime}`;

  } catch (error) {
    console.error(error);
    errorBox.textContent = "Something went wrong. Please try again.";
    errorBox.hidden = false;
    btn.textContent = "Confirm Appointment";
    btn.disabled = false;
  }
}

// Start
initBookingPage();