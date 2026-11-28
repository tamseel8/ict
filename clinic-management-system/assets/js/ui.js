/* =========================================================
   ui.js — App shell rendering & global UI functions
   ========================================================= */

function renderAppShell() {
  const session = getSession();
  if (!session) return;

  const page      = document.body.dataset.page || "";
  const navItem   = NAV_ITEMS.find(function (item) { return item.page === page; });
  const pageTitle = navItem ? navItem.label : "Community Care Clinic";

  renderSidebar(session, page);
  renderTopbar(pageTitle);
  wireMobileSidebar();
}

function renderSidebar(session, activePage) {
  const root = document.getElementById("sidebar");
  if (!root) return;

  const linksHtml = NAV_ITEMS
    .filter(function (item) { return item.roles.includes(session.role); })
    .map(function (item) {
      const activeClass = item.page === activePage ? " is-active" : "";
      return (
        '<a class="sidebar__link' + activeClass + '" href="' + item.href + '">' +
          '<span class="sidebar__icon">' + item.icon + '</span>' +
          '<span>' + escapeHtml(item.label) + '</span>' +
        '</a>'
      );
    })
    .join("");

  const roleLabel = ROLE_LABELS[session.role] || session.role;

  root.innerHTML =
    '<div class="sidebar__brand">' +
      '<span class="sidebar__logo">+</span>' +
      '<div>' +
        '<div class="sidebar__title">Community Care</div>' +
        '<div class="sidebar__subtitle">Clinic Management</div>' +
      '</div>' +
    '</div>' +

    '<nav class="sidebar__nav">' + linksHtml + '</nav>' +

    '<div class="sidebar__footer">' +
      '<div class="sidebar__user">' +
        '<div class="avatar">' + escapeHtml(getInitials(session.name)) + '</div>' +
        '<div>' +
          '<div class="sidebar__user-name">' + escapeHtml(session.name) + '</div>' +
          '<div class="sidebar__user-role">' + escapeHtml(roleLabel) + '</div>' +
        '</div>' +
      '</div>' +
      '<button type="button" class="sidebar__signout" id="logout-btn">Sign out</button>' +
    '</div>';

  root.querySelector("#logout-btn").addEventListener("click", logout);
}

function renderTopbar(title) {
  const root = document.getElementById("topbar");
  if (!root) return;

  root.innerHTML =
    '<button type="button" class="topbar__menu" id="menu-toggle" aria-label="Toggle navigation">☰</button>' +
    '<h1 class="topbar__title">' + escapeHtml(title) + '</h1>';
}

function wireMobileSidebar() {
  const toggle = document.getElementById("menu-toggle");
  if (!toggle) return;

  let overlay = document.querySelector(".sidebar-overlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.className = "sidebar-overlay";
    document.body.appendChild(overlay);
  }

  function closeSidebar() {
    document.body.classList.remove("sidebar-open");
  }

  toggle.addEventListener("click", function () {
    document.body.classList.toggle("sidebar-open");
  });

  overlay.addEventListener("click", closeSidebar);

  document.querySelectorAll(".sidebar__link").forEach(function (link) {
    link.addEventListener("click", function () {
      if (window.innerWidth <= 900) closeSidebar();
    });
  });
}

/* ---------- Toast System (The missing piece!) ---------- */
function showToast(message, type = "success") {
  let container = document.querySelector(".toast-container");
  if (!container) {
    container = document.createElement("div");
    container.className = "toast-container";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = "toast toast--" + type;
  
  // Choose icon based on type (If you don't have Phosphor icons loaded, this will just be empty space)
  const icon = type === "success" ? "ph-check-circle" : "ph-warning-circle";
  
  toast.innerHTML = `
    <i class="ph ${icon}" style="font-size: 20px;"></i>
    <span>${escapeHtml(message)}</span>
  `;
  
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("hiding");
    toast.addEventListener("animationend", () => toast.remove());
  }, 3500);
}