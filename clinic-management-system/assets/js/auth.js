/* =========================================================
   auth.js — Session helpers
   ========================================================= */

const SESSION_KEY = "clinicUser";

function getSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    return null;
  }
}

function requireAuth() {
  const session = getSession();
  if (!session) {
    // If not logged in, send to login page
    window.location.replace("login.html"); 
    return null;
  }
  
  const currentPage = window.location.pathname.split('/').pop();
  if (session.role === "patient" && currentPage !== "patient-portal.html" && currentPage !== "book.html") {
    window.location.replace("patient-portal.html");
    return null;
  }

  return session;
}

function logout() {
  localStorage.removeItem(SESSION_KEY);
  // On logout, send them back to the public landing page
  window.location.replace("index.html"); 
}
function canAccess(session, allowedRoles) {
  if (!session || !Array.isArray(allowedRoles)) return false;
  return allowedRoles.includes(session.role);
}