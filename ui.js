
// =====================================
// GET HTML ELEMENTS
// =====================================

const modal = document.getElementById("authModal");

const authTitle = document.getElementById("authTitle");
const authDescription = document.getElementById("authDescription");

const authForm = document.getElementById("authForm");
const authMessage = document.getElementById("authMessage");

const restaurantName = document.getElementById("restaurantName");
const restaurantNameLabel = document.querySelector(
  'label[for="restaurantName"]'
);

const navLinks = document.querySelector(".nav-links");
const navActions = document.querySelector(".nav-actions");

// =====================================
// AUTHENTICATION POPUP
// =====================================

function openAuth(mode) {
  if (!modal || !authForm) return;

  authForm.reset();

  if (window.setAuthMode) {
    window.setAuthMode(mode);
  }

  modal.classList.add("active");

  if (mode === "register") {
    authTitle.textContent = "Register your restaurant";

    authDescription.textContent =
      "Create your restaurant account on MENU.";

    restaurantName.hidden = false;
    restaurantNameLabel.hidden = false;
    restaurantName.required = true;

  } else {
    authTitle.textContent = "Welcome back";

    authDescription.textContent =
      "Sign in to your restaurant account.";

    restaurantName.hidden = true;
    restaurantNameLabel.hidden = true;
    restaurantName.required = false;
  }

  authMessage.textContent = "";
  authMessage.style.color = "#173d32";

  closeMenu();
}

// =====================================
// CLOSE AUTHENTICATION POPUP
// =====================================

function closeAuth() {
  if (!modal) return;

  modal.classList.remove("active");
}

// =====================================
// MOBILE NAVIGATION
// =====================================

function toggleMenu() {
  if (!navLinks || !navActions) return;

  navLinks.classList.toggle("show");
  navActions.classList.toggle("show");
}

function closeMenu() {
  if (!navLinks || !navActions) return;

  navLinks.classList.remove("show");
  navActions.classList.remove("show");
}

// =====================================
// CLOSE POPUP WHEN BACKGROUND IS TAPPED
// =====================================

modal.addEventListener("click", function(event) {
  if (event.target === modal) {
    closeAuth();
  }
});

// =====================================
// CLOSE POPUP WITH ESCAPE KEY
// =====================================

document.addEventListener("keydown", function(event) {
  if (event.key === "Escape") {
    closeAuth();
    closeMenu();
  }
});

// =====================================
// CLOSE MOBILE MENU AFTER LINK IS TAPPED
// =====================================

document.querySelectorAll(".nav-links a").forEach(link => {
  link.addEventListener("click", closeMenu);
});

// =====================================
// MAKE FUNCTIONS AVAILABLE TO HTML
// =====================================

window.openAuth = openAuth;
window.closeAuth = closeAuth;
window.toggleMenu = toggleMenu;

console.log("MENU interface loaded successfully.");
