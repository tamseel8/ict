/* =========================================================
   patient-portal.js
   ========================================================= */

const session = requireAuth();

if (session && session.role === "patient") {
  document.getElementById("patient-name").textContent = session.name;
  initPatientData(session.id);
} else if (session) {
  window.location.href = "dashboard.html";
}

async function initPatientData(patientId) {
  try {
    const [appointments, doctors, records] = await Promise.all([
      getAppointments(),
      getDoctors(),
      getMedicalRecords()
    ]);

    const myAppts = appointments.filter(a => a.patientId === patientId);
    const myRecords = records.filter(r => r.patientId === patientId);

    renderMyAppointments(myAppts, doctors);
    renderMyRecords(myRecords, doctors);
    
    // Setup Chat
    setupPatientChat(patientId, myAppts, doctors);

  } catch (err) {
    console.error(err);
  }
}

function renderMyAppointments(appts, doctors) {
  const tbody = document.getElementById("my-appointments-body");
  if (!tbody) return;

  if (appts.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="text-center text-muted">You have no appointments booked.</td></tr>`;
    return;
  }

  const sorted = [...appts].sort((a, b) => b.date.localeCompare(a.date));

  tbody.innerHTML = sorted.map(a => {
    const dr = doctors.find(d => d.id === a.doctorId);
    let badgeClass = a.status === "Completed" ? "badge-success" : (a.status === "Cancelled" ? "badge-danger" : "badge-info");
    
    return `
      <tr>
        <td><strong>${a.date}</strong> at ${a.time}</td>
        <td>${dr ? escapeHtml(dr.name) : "Unknown Doctor"}</td>
        <td>${escapeHtml(a.reason)}</td>
        <td><span class="badge ${badgeClass}">${a.status}</span></td>
      </tr>
    `;
  }).join("");
}

function renderMyRecords(records, doctors) {
  const tbody = document.getElementById("my-records-body");
  if (!tbody) return;

  if (records.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="text-center text-muted">No medical records found.</td></tr>`;
    return;
  }

  tbody.innerHTML = records.map(r => {
    const dr = doctors.find(d => d.id === r.doctorId);
    return `
      <tr>
        <td>${r.date}</td>
        <td>${dr ? escapeHtml(dr.name) : "Unknown"}</td>
        <td>${escapeHtml(r.diagnosis)}</td>
        <td>${escapeHtml(r.prescription || "None")}</td>
      </tr>
    `;
  }).join("");
}

/* ---------- CHAT LOGIC ---------- */
let activeChatDoctorId = null;
let activeChatChannel = null;

function setupPatientChat(patientId, myAppts, allDoctors) {
  const docSelect = document.getElementById("chat-doctor-select");
  const chatWindow = document.getElementById("chat-window");
  const chatEmptyState = document.getElementById("chat-empty-state");
  const chatMessages = document.getElementById("chat-messages");
  const chatForm = document.getElementById("chat-form");
  const chatInput = document.getElementById("chat-input");

  // 1. Populate dropdown with doctors this patient has seen
  const myDoctorIds = [...new Set(myAppts.map(a => a.doctorId))];
  const myDoctors = allDoctors.filter(d => myDoctorIds.includes(d.id));

  if (myDoctors.length > 0) {
    docSelect.innerHTML = '<option value="">Select a doctor...</option>' + 
      myDoctors.map(d => `<option value="${d.id}">${escapeHtml(d.name)}</option>`).join("");
  } else {
    docSelect.innerHTML = '<option value="">No doctors available (book an appointment first)</option>';
  }

  // 2. When doctor is selected, load the chat history
  docSelect.addEventListener("change", async function() {
    const docId = this.value;
    if (!docId) {
      chatWindow.style.display = "none";
      chatEmptyState.style.display = "block";
      return;
    }

    activeChatDoctorId = docId;
    chatEmptyState.style.display = "none";
    chatWindow.style.display = "block";
    chatMessages.innerHTML = '<p class="text-muted text-center">Loading messages...</p>';

    // Fetch messages
    const msgs = await getMessages(patientId, docId);
    renderChatMessages(msgs, patientId, chatMessages);

    // Setup Realtime Listener
    if (activeChatChannel) supabaseClient.removeChannel(activeChatChannel);
    
    activeChatChannel = supabaseClient
      .channel('patient-chat')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, payload => {
        const newMsg = payload.new;
        // Only add if it belongs to this chat
        if ((newMsg.sender_id === patientId && newMsg.receiver_id === docId) || 
            (newMsg.sender_id === docId && newMsg.receiver_id === patientId)) {
          appendBubble(newMsg, patientId, chatMessages);
        }
      })
      .subscribe();
  });

  // 3. Handle sending a message
  chatForm.addEventListener("submit", async function(e) {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (!text || !activeChatDoctorId) return;

    chatInput.value = ""; // Clear input
    await sendMessage(patientId, activeChatDoctorId, text);
    // The Realtime listener will automatically catch this and draw it!
  });
}

function renderChatMessages(msgs, currentUserId, container) {
  if (msgs.length === 0) {
    container.innerHTML = '<p class="text-muted text-center" style="margin-top: 20px;">No messages yet. Say hello!</p>';
    return;
  }
  container.innerHTML = "";
  msgs.forEach(msg => appendBubble(msg, currentUserId, container));
  container.scrollTop = container.scrollHeight; // Scroll to bottom
}

function appendBubble(msg, currentUserId, container) {
  // Clear "No messages yet" if it exists
  if (container.querySelector('.text-muted')) container.innerHTML = "";
  
  const isSentByMe = msg.sender_id === currentUserId;
  const bubbleClass = isSentByMe ? "chat-bubble--sent" : "chat-bubble--received";
  
  const time = new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const html = `
    <div class="chat-bubble ${bubbleClass}">
      ${escapeHtml(msg.content)}
      <span class="chat-time">${time}</span>
    </div>
  `;
  
  container.insertAdjacentHTML('beforeend', html);
  container.scrollTop = container.scrollHeight;
}