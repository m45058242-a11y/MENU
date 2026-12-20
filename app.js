
import { auth, db } from "./firebase.js";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  signInAnonymously
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import {
  doc,
  setDoc,
  getDoc,
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  query,
  where,
  orderBy,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// =====================================
// SETTINGS
// =====================================

const CLOUDINARY_CLOUD_NAME = "xo2rophp";
const CLOUDINARY_UPLOAD_PRESET = "menu_food_photos";

const MENU_WEBSITE =
  "https://m45058242-a11y.github.io/MENU/";

// =====================================
// HTML ELEMENTS
// =====================================

const authForm = document.getElementById("authForm");
const authMessage = document.getElementById("authMessage");

const dashboard = document.getElementById("dashboard");
const dashboardHome = document.getElementById("dashboardHome");
const menuManagement = document.getElementById("menuManagement");
const tablesManagement = document.getElementById("tablesManagement");
const ordersManagement = document.getElementById("ordersManagement");
const customerPage = document.getElementById("customerPage");

const kitchenManagement =
  document.getElementById("kitchenManagement");

const kitchenManagementButton =
  document.getElementById("kitchenManagementButton");

const foodForm = document.getElementById("foodForm");
const foodList = document.getElementById("foodList");
const foodMessage = document.getElementById("foodMessage");

const menuManagementButton =
  document.getElementById("menuManagementButton");

const tablesManagementButton =
  document.getElementById("tablesManagementButton");

const ordersManagementButton =
  document.getElementById("ordersManagementButton");

const foodCameraInput =
  document.getElementById("foodCameraInput");

const foodGalleryInput =
  document.getElementById("foodGalleryInput");

const foodPhotoPreview =
  document.getElementById("foodPhotoPreview");

const foodPhotoPreviewContainer =
  document.getElementById("foodPhotoPreviewContainer");

const tableForm = document.getElementById("tableForm");
const tableNameInput = document.getElementById("tableName");
const tableMessage = document.getElementById("tableMessage");
const tableList = document.getElementById("tableList");

const customerRestaurantName =
  document.getElementById("customerRestaurantName");

const customerTableName =
  document.getElementById("customerTableName");

const customerFoodList =
  document.getElementById("customerFoodList");

const customerCartItems =
  document.getElementById("customerCartItems");

const customerCartTotal =
  document.getElementById("customerCartTotal");

const customerOrderNote =
  document.getElementById("customerOrderNote");

const sendCustomerOrderButton =
  document.getElementById("sendCustomerOrderButton");

const customerOrderMessage =
  document.getElementById("customerOrderMessage");

const ordersList =
  document.getElementById("ordersList");

const ordersMessage =
  document.getElementById("ordersMessage");

// STAFF MANAGEMENT ELEMENTS

const staffManagement =
  document.getElementById("staffManagement");

const staffManagementButton =
  document.getElementById("staffManagementButton");

const addStaffButton =
  document.getElementById("addStaffButton");

const staffForm =
  document.getElementById("staffForm");

const cancelStaffButton =
  document.getElementById("cancelStaffButton");

const staffList =
  document.getElementById("staffList");

// =====================================
// APP VARIABLES
// =====================================

let currentMode = "register";

let selectedFoodPhoto = null;
let previewObjectUrl = null;

let editingFoodId = null;
let existingPhotoUrl = "";
let existingPhotoPublicId = "";
let removeExistingPhoto = false;

let currentOrdersUnsubscribe = null;
let customerOrderUnsubscribe = null;
let currentCustomerOrderId = "";

let customerRestaurantId = "";
let customerTableId = "";
let customerTableNameValue = "";

let customerCart = new Map();
let customerSendingOrder = false;

// =====================================
// HELPER FUNCTIONS
// =====================================

function makeElement(tag, className, text) {
  const element = document.createElement(tag);

  if (className) {
    element.className = className;
  }

  if (text !== undefined) {
    element.textContent = text;
  }

  return element;
}

function formatMoney(amount) {
  return "GH₵" + Number(amount || 0).toFixed(2);
}


function hideRestaurantSections() {
  if (dashboardHome) dashboardHome.hidden = true;
  if (menuManagement) menuManagement.hidden = true;
  if (tablesManagement) tablesManagement.hidden = true;
  if (ordersManagement) ordersManagement.hidden = true;
  if (kitchenManagement) kitchenManagement.hidden = true;
  if (staffManagement) staffManagement.hidden = true;
  if (foodForm) foodForm.hidden = true;
  if (tableForm) tableForm.hidden = true;
}

// =====================================
// DASHBOARD STATISTICS
// =====================================

async function updateDashboardStats(restaurantId) {
  try {
    const [ordersSnapshot, menuSnapshot, tablesSnapshot] =
      await Promise.all([
        getDocs(collection(db, "restaurants", restaurantId, "orders")),
        getDocs(collection(db, "restaurants", restaurantId, "menuItems")),
        getDocs(collection(db, "restaurants", restaurantId, "tables"))
      ]);

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    let todayOrders = 0;
    let todaySales = 0;

    ordersSnapshot.forEach(orderDoc => {
      const order = orderDoc.data();
      const orderDate = order.createdAt?.toDate?.();

      if (orderDate && orderDate >= startOfToday) {
        todayOrders++;
        todaySales += Number(order.total || 0);
      }
    });

    document.getElementById("ordersCount").textContent =
      todayOrders;

    document.getElementById("salesTotal").textContent =
      formatMoney(todaySales);

    document.getElementById("menuCount").textContent =
      menuSnapshot.size;

    document.getElementById("tablesCount").textContent =
      tablesSnapshot.size;

  } catch (error) {
    console.error("Dashboard statistics error:", error);
  }
}


// =====================================
// AUTHENTICATION MODE
// =====================================

window.setAuthMode = function(mode) {
  currentMode = mode;
};

// =====================================
// CHECK CUSTOMER QR LINK
// =====================================

const pageParams = new URLSearchParams(window.location.search);

customerRestaurantId = pageParams.get("restaurant") || "";
customerTableId = pageParams.get("table") || "";

const isCustomerRoute =
  Boolean(customerRestaurantId && customerTableId);

// =====================================
// SHOW LANDING OR DASHBOARD
// =====================================

function showPage(isLoggedIn) {
  const landingSections = document.querySelectorAll(
    ".hero, .intro, .features, .final-cta"
  );

  const footer = document.querySelector("footer");

  const navLinks = document.querySelector(".nav-links");
  const navActions = document.querySelector(".nav-actions");
  const menuToggle = document.querySelector(".menu-toggle");

  if (isCustomerRoute) {
    landingSections.forEach(section => {
      section.hidden = true;
    });

    if (footer) footer.hidden = true;
    if (dashboard) dashboard.hidden = true;

    if (customerPage) customerPage.hidden = false;

    if (navLinks) navLinks.hidden = true;
    if (navActions) navActions.hidden = true;
    if (menuToggle) menuToggle.hidden = true;

    return;
  }

  if (customerPage) customerPage.hidden = true;

  landingSections.forEach(section => {
    section.hidden = isLoggedIn;
  });

  if (footer) footer.hidden = isLoggedIn;
  if (dashboard) dashboard.hidden = !isLoggedIn;

  if (navLinks) navLinks.hidden = isLoggedIn;
  if (navActions) navActions.hidden = isLoggedIn;
  if (menuToggle) menuToggle.hidden = isLoggedIn;

  if (!isLoggedIn) {
    window.showDashboard();
  }
}

// =====================================
// CREATE / UPDATE PUBLIC RESTAURANT
// =====================================

async function syncPublicRestaurant(user, restaurantData) {
  const publicRef = doc(
    db,
    "publicRestaurants",
    user.uid
  );

  await setDoc(publicRef, {
    restaurantName:
      restaurantData.restaurantName || "Restaurant",

    status: restaurantData.status || "active"
  });
}

// =====================================
// AUTHENTICATION STATE
// =====================================

onAuthStateChanged(auth, async function(user) {
  showPage(!!user);

  if (isCustomerRoute) {
    try {
      if (!user) {
        await signInAnonymously(auth);
        return;
      }

      if (user.isAnonymous) {
        if (!window.customerMenuStarted) {
          window.customerMenuStarted = true;
          await loadCustomerMenu();
        }
      } else {
        customerFoodList.textContent =
          "Please open the customer QR menu in a separate browser session.";
      }

    } catch (error) {
      console.error("Customer authentication error:", error);

      customerFoodList.textContent =
        "Could not start customer session: " + error.message;
    }

    return;
  }

  if (!user) {
    stopOrdersListener();
    return;
  }

  try {
    const restaurantRef = doc(
      db,
      "restaurants",
      user.uid
    );

    const restaurantSnap = await getDoc(restaurantRef);

    if (!restaurantSnap.exists()) {
      console.error("Restaurant profile not found.");
      return;
    }

    const restaurantData = restaurantSnap.data();

    const restaurantName =
      restaurantData.restaurantName || user.email;

    const dashboardName =
      document.getElementById("dashboardRestaurantName");

    if (dashboardName) {
      dashboardName.textContent = restaurantName;
    }

    // Ensure older restaurant accounts also have
    // a public profile for customer QR menus.

    await syncPublicRestaurant(user, restaurantData);

    startOrdersListener(user.uid);
    updateDashboardStats(user.uid);

  } catch (error) {
    console.error("Restaurant loading error:", error);
  }

  if (window.closeAuth) {
    window.closeAuth();
  }
});

// =====================================
// REGISTER AND SIGN IN
// =====================================

if (authForm) {
  authForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const name =
      document.getElementById("restaurantName").value.trim();

    const email =
      document.getElementById("ownerEmail").value.trim();

    const password =
      document.getElementById("ownerPassword").value;

    authMessage.style.color = "#173d32";
    authMessage.textContent = "Please wait...";

    try {
      if (currentMode === "register") {
        if (!name) {
          authMessage.textContent =
            "Please enter your restaurant name.";
          return;
        }

        const result = await createUserWithEmailAndPassword(
          auth,
          email,
          password
        );

        const restaurantData = {
          restaurantName: name,
          email,
          ownerUid: result.user.uid,
          createdAt: serverTimestamp(),
          status: "active"
        };

        await setDoc(
          doc(db, "restaurants", result.user.uid),
          restaurantData
        );

        await syncPublicRestaurant(
          result.user,
          restaurantData
        );

      } else {
        await signInWithEmailAndPassword(
          auth,
          email,
          password
        );
      }

    } catch (error) {
      console.error("Authentication error:", error);

      authMessage.style.color = "#c0392b";

      if (error.code === "auth/email-already-in-use") {
        authMessage.textContent =
          "This email already has an account. Please sign in.";

      } else if (error.code === "auth/weak-password") {
        authMessage.textContent =
          "Password must be at least 6 characters.";

      } else if (
        error.code === "auth/invalid-credential" ||
        error.code === "auth/wrong-password" ||
        error.code === "auth/user-not-found"
      ) {
        authMessage.textContent =
          "Incorrect email or password.";

      } else if (error.code === "permission-denied") {
        authMessage.textContent =
          "Firebase denied this request. Check your Firestore rules.";

      } else {
        authMessage.textContent =
          error.message || "Something went wrong.";
      }
    }
  });
}

// =====================================
// SIGN OUT
// =====================================

window.logout = async function() {
  stopOrdersListener();

  try {
    await signOut(auth);
  } catch (error) {
    console.error(error);
    alert("Could not sign out: " + error.message);
  }
};

// =====================================
// DASHBOARD NAVIGATION
// =====================================

if (menuManagementButton) {
  menuManagementButton.addEventListener("click", function() {
    hideRestaurantSections();

    menuManagement.hidden = false;

    loadFoodItems();
  });
}

if (tablesManagementButton) {
  tablesManagementButton.addEventListener("click", function() {
    hideRestaurantSections();

    tablesManagement.hidden = false;

    loadTables();
  });
}

if (ordersManagementButton) {
  ordersManagementButton.addEventListener("click", function() {
    hideRestaurantSections();

    ordersManagement.hidden = false;

    renderCurrentOrders();
  });
}


window.showDashboard = function() {
  if (isCustomerRoute) return;

  hideRestaurantSections();

  if (dashboardHome) {
    dashboardHome.hidden = false;
  }
};


if (kitchenManagementButton) {
  kitchenManagementButton.addEventListener("click", function() {
    hideRestaurantSections();

    if (kitchenManagement) {
      kitchenManagement.hidden = false;
    }

    renderKitchenOrders();
  });
}

// STAFF MANAGEMENT NAVIGATION

if (staffManagementButton) {
  staffManagementButton.addEventListener("click", function() {
    hideRestaurantSections();

    if (staffManagement) {
      staffManagement.hidden = false;
    }

    loadStaff();
  });
}

// =====================================
// FOOD PHOTO EDITOR
// =====================================

function resetFoodEditor() {
  editingFoodId = null;
  existingPhotoUrl = "";
  existingPhotoPublicId = "";
  removeExistingPhoto = false;

  clearFoodPhoto();
}

window.openFoodForm = function() {
  foodForm.reset();

  resetFoodEditor();

  foodMessage.textContent = "";
  foodMessage.style.color = "#173d32";

  const saveButton =
    foodForm.querySelector('button[type="submit"]');

  saveButton.textContent = "Save food item";

  foodForm.hidden = false;
};

window.closeFoodForm = function() {
  foodForm.hidden = true;
  resetFoodEditor();
};

window.openFoodCamera = function() {
  foodCameraInput.click();
};

window.openFoodGallery = function() {
  foodGalleryInput.click();
};

// =====================================
// HANDLE SELECTED PHOTO
// =====================================

function handleFoodPhoto(event) {
  const file = event.target.files[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    foodMessage.style.color = "#c0392b";
    foodMessage.textContent = "Please select an image.";

    event.target.value = "";
    return;
  }

  if (file.size > 10 * 1024 * 1024) {
    foodMessage.style.color = "#c0392b";
    foodMessage.textContent =
      "Picture is too large. Choose an image under 10 MB.";

    event.target.value = "";
    return;
  }

  selectedFoodPhoto = file;
  removeExistingPhoto = false;

  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
  }

  previewObjectUrl = URL.createObjectURL(file);

  foodPhotoPreview.src = previewObjectUrl;
  foodPhotoPreviewContainer.hidden = false;

  foodMessage.textContent = "";
}

if (foodCameraInput) {
  foodCameraInput.addEventListener("change", handleFoodPhoto);
}

if (foodGalleryInput) {
  foodGalleryInput.addEventListener("change", handleFoodPhoto);
}

// =====================================
// CLEAR PHOTO
// =====================================

function clearFoodPhoto() {
  selectedFoodPhoto = null;

  if (foodCameraInput) foodCameraInput.value = "";
  if (foodGalleryInput) foodGalleryInput.value = "";

  if (foodPhotoPreview) foodPhotoPreview.src = "";

  if (foodPhotoPreviewContainer) {
    foodPhotoPreviewContainer.hidden = true;
  }

  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = null;
  }
}

window.removeFoodPhoto = function() {
  clearFoodPhoto();

  if (editingFoodId && existingPhotoUrl) {
    removeExistingPhoto = true;
    existingPhotoUrl = "";
    existingPhotoPublicId = "";
  }

  foodMessage.textContent = "Picture removed.";
};

// =====================================
// CLOUDINARY PHOTO UPLOAD
// =====================================

async function uploadFoodPhoto(file) {
  const uploadUrl =
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`;

  const formData = new FormData();

  formData.append("file", file);
  formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
  formData.append("folder", "menu_food_photos");

  const response = await fetch(uploadUrl, {
    method: "POST",
    body: formData
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.error?.message || "Cloudinary photo upload failed."
    );
  }

  return {
    photoUrl: result.secure_url,
    photoPublicId: result.public_id
  };
}

// =====================================
// EDIT FOOD ITEM
// =====================================

window.editFoodItem = async function(foodId) {
  const user = auth.currentUser;

  if (!user) {
    alert("Please sign in first.");
    return;
  }

  try {
    foodMessage.style.color = "#173d32";
    foodMessage.textContent = "Loading food details...";

    const foodRef = doc(
      db,
      "restaurants",
      user.uid,
      "menuItems",
      foodId
    );

    const foodSnap = await getDoc(foodRef);

    if (!foodSnap.exists()) {
      alert("This food item could not be found.");
      return;
    }

    const food = foodSnap.data();

    foodForm.reset();
    resetFoodEditor();

    editingFoodId = foodId;

    document.getElementById("foodName").value =
      food.name || "";

    document.getElementById("foodCategory").value =
      food.category || "";

    document.getElementById("foodPrice").value =
      food.price ?? "";

    document.getElementById("foodDescription").value =
      food.description || "";

    existingPhotoUrl = food.photoUrl || "";
    existingPhotoPublicId = food.photoPublicId || "";

    if (existingPhotoUrl) {
      foodPhotoPreview.src = existingPhotoUrl;
      foodPhotoPreviewContainer.hidden = false;
    }

    const saveButton =
      foodForm.querySelector('button[type="submit"]');

    saveButton.textContent = "Update food item";

    foodMessage.textContent = "";
    foodForm.hidden = false;

    foodForm.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

  } catch (error) {
    console.error("Food editing error:", error);

    foodMessage.style.color = "#c0392b";
    foodMessage.textContent =
      "Could not open food item: " + error.message;
  }
};

// =====================================
// SAVE OR UPDATE FOOD ITEM
// =====================================

if (foodForm) {
  foodForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const user = auth.currentUser;

    if (!user) {
      foodMessage.textContent = "Please sign in first.";
      return;
    }

    const name =
      document.getElementById("foodName").value.trim();

    const category =
      document.getElementById("foodCategory").value;

    const price =
      Number(document.getElementById("foodPrice").value);

    const description =
      document.getElementById("foodDescription").value.trim();

    if (!name || !category || !Number.isFinite(price) || price <= 0) {
      foodMessage.style.color = "#c0392b";
      foodMessage.textContent =
        "Enter a food name, category and valid price.";
      return;
    }

    foodMessage.style.color = "#173d32";

    foodMessage.textContent = selectedFoodPhoto
      ? "Uploading food picture..."
      : editingFoodId
        ? "Updating food item..."
        : "Saving food item...";

    const saveButton =
      foodForm.querySelector('button[type="submit"]');

    saveButton.disabled = true;

    try {
      let photoData = {
        photoUrl: existingPhotoUrl,
        photoPublicId: existingPhotoPublicId
      };

      if (selectedFoodPhoto) {
        photoData = await uploadFoodPhoto(selectedFoodPhoto);

      } else if (removeExistingPhoto) {
        photoData = {
          photoUrl: "",
          photoPublicId: ""
        };
      }

      const foodData = {
        name,
        category,
        price,
        description,
        photoUrl: photoData.photoUrl,
        photoPublicId: photoData.photoPublicId,
        available: true
      };

      if (editingFoodId) {
        await updateDoc(
          doc(db, "restaurants", user.uid, "menuItems", editingFoodId),
          {
            ...foodData,
            updatedAt: serverTimestamp()
          }
        );

        foodMessage.textContent =
          "Food item updated successfully!";

      } else {
        await addDoc(
          collection(db, "restaurants", user.uid, "menuItems"),
          {
            ...foodData,
            createdAt: serverTimestamp()
          }
        );

        foodMessage.textContent =
          "Food item saved successfully!";
      }

      foodMessage.style.color = "#173d32";

      foodForm.reset();
      resetFoodEditor();

      await loadFoodItems();
     updateDashboardStats(auth.currentUser.uid);
     
      setTimeout(() => {
        foodForm.hidden = true;
        foodMessage.textContent = "";
        saveButton.textContent = "Save food item";
      }, 1200);

    } catch (error) {
      console.error("Food saving error:", error);

      foodMessage.style.color = "#c0392b";
      foodMessage.textContent =
        "Could not save food item: " + error.message;

    } finally {
      saveButton.disabled = false;
    }
  });
}

// =====================================
// DELETE FOOD ITEM
// =====================================

window.deleteFoodItem = async function(foodId) {
  const user = auth.currentUser;

  if (!user) {
    alert("Please sign in first.");
    return;
  }

  if (!confirm("Are you sure you want to delete this food item?")) {
    return;
  }

  try {
    await deleteDoc(
      doc(db, "restaurants", user.uid, "menuItems", foodId)
    );

    alert("Food item deleted successfully!");

    await loadFoodItems();

  } catch (error) {
    console.error("Food deletion error:", error);
    alert("Could not delete food item: " + error.message);
  }
};

// =====================================
// LOAD FOOD ITEMS FOR OWNER
// =====================================

async function loadFoodItems() {
  const user = auth.currentUser;

  if (!user) return;

  foodList.innerHTML = "<p>Loading food items...</p>";

  try {
    const snapshot = await getDocs(
      collection(db, "restaurants", user.uid, "menuItems")
    );

    foodList.innerHTML = "";

    if (snapshot.empty) {
      foodList.innerHTML =
        "<p>You haven't added any food items yet.</p>";
      return;
    }

    snapshot.forEach(item => {
      const food = item.data();

      const card = makeElement("article", "stat-card food-item-card");

      if (food.photoUrl) {
        const image = makeElement("img", "food-item-image");
        image.src = food.photoUrl;
        image.alt = food.name || "Food picture";
        image.loading = "lazy";
        card.appendChild(image);
      }

      const title = makeElement("h3", "", food.name || "Unnamed food");
      const category = makeElement("p", "", food.category || "Uncategorized");

      const price = makeElement(
        "h2",
        "",
        formatMoney(food.price)
      );

      const description = makeElement(
        "p",
        "food-description",
        food.description || ""
      );

      const actions = makeElement("div", "food-item-actions");

      const editButton = makeElement("button", "food-edit-button", "✏️ Edit");
      editButton.type = "button";
      editButton.addEventListener("click", () => {
        window.editFoodItem(item.id);
      });

      const deleteButton = makeElement(
        "button",
        "food-delete-button",
        "🗑️ Delete"
      );

      deleteButton.type = "button";
      deleteButton.addEventListener("click", () => {
        window.deleteFoodItem(item.id);
      });

      actions.append(editButton, deleteButton);

      card.append(
        title,
        category,
        price,
        description,
        actions
      );

      foodList.appendChild(card);
    });

  } catch (error) {
    console.error("Food loading error:", error);

    foodList.textContent =
      "Could not load food items: " + error.message;
  }
}

// =====================================
// TABLE MANAGEMENT
// =====================================

window.openTableForm = function() {
  tableForm.reset();

  tableMessage.textContent = "";
  tableMessage.style.color = "#173d32";

  tableForm.hidden = false;
  tableNameInput.focus();
};

window.closeTableForm = function() {
  tableForm.hidden = true;
  tableForm.reset();
  tableMessage.textContent = "";
};

function createTableQRLink(restaurantId, tableId) {
  return (
    MENU_WEBSITE +
    "?restaurant=" + encodeURIComponent(restaurantId) +
    "&table=" + encodeURIComponent(tableId)
  );
}

// =====================================
// CREATE TABLE
// =====================================

if (tableForm) {
  tableForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const user = auth.currentUser;

    if (!user) {
      tableMessage.textContent = "Please sign in first.";
      return;
    }

    const name = tableNameInput.value.trim();

    if (!name) {
      tableMessage.textContent = "Enter a table name or number.";
      return;
    }

    const saveButton =
      tableForm.querySelector('button[type="submit"]');

    saveButton.disabled = true;

    tableMessage.style.color = "#173d32";
    tableMessage.textContent = "Saving table...";

    try {
      await addDoc(
        collection(db, "restaurants", user.uid, "tables"),
        {
          name,
          status: "available",
          createdAt: serverTimestamp()
        }
      );

      tableMessage.style.color = "#173d32";
      tableMessage.textContent = "Table saved successfully!";

      tableForm.reset();

      await loadTables();

      setTimeout(() => {
        tableForm.hidden = true;
        tableMessage.textContent = "";
      }, 1200);

    } catch (error) {
      console.error("Table saving error:", error);

      tableMessage.style.color = "#c0392b";
      tableMessage.textContent =
        "Could not save table: " + error.message;

    } finally {
      saveButton.disabled = false;
    }
  });
}

// =====================================
// QR CODE IMAGE FOR PDF
// =====================================

async function getQRImageData(qrContainer) {
  const canvas = qrContainer.querySelector("canvas");

  if (canvas) {
    return canvas.toDataURL("image/png");
  }

  const image = qrContainer.querySelector("img");

  if (image) {
    if (!image.complete) {
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = reject;
      });
    }

    const canvasFromImage = document.createElement("canvas");

    canvasFromImage.width = image.naturalWidth || 200;
    canvasFromImage.height = image.naturalHeight || 200;

    const context = canvasFromImage.getContext("2d");

    context.drawImage(
      image,
      0,
      0,
      canvasFromImage.width,
      canvasFromImage.height
    );

    return canvasFromImage.toDataURL("image/png");
  }

  throw new Error("QR code image is not ready.");
}

// =====================================
// DOWNLOAD QR PDF
// =====================================

async function downloadTablePDF(
  qrContainer,
  tableName,
  restaurantName
) {
  try {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      alert("PDF library did not load. Please refresh the page.");
      return;
    }

    const qrImage = await getQRImageData(qrContainer);

    const { jsPDF } = window.jspdf;

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4"
    });

    const pageWidth = pdf.internal.pageSize.getWidth();

    pdf.setTextColor(23, 61, 50);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(30);

    pdf.text("MENU", pageWidth / 2, 35, {
      align: "center"
    });

    pdf.setFontSize(12);
    pdf.setFont("helvetica", "normal");

    pdf.text(
      "Every Restaurant. One Smart Menu.",
      pageWidth / 2,
      44,
      { align: "center" }
    );

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(22);

    pdf.text(
      restaurantName || "Restaurant",
      pageWidth / 2,
      70,
      { align: "center" }
    );

    pdf.setFontSize(18);

    pdf.text(
      tableName,
      pageWidth / 2,
      85,
      { align: "center" }
    );

    const qrSize = 95;
    const qrX = (pageWidth - qrSize) / 2;

    pdf.addImage(qrImage, "PNG", qrX, 100, qrSize, qrSize);

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(15);

    pdf.text(
      "Scan to open this table's menu",
      pageWidth / 2,
      215,
      { align: "center" }
    );

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(11);

    pdf.text(
      "Thank you for dining with us.",
      pageWidth / 2,
      230,
      { align: "center" }
    );

    const safeName = tableName.replace(/[^a-z0-9-_]/gi, "-");

    pdf.save("MENU-" + safeName + "-QR.pdf");

  } catch (error) {
    console.error("PDF download error:", error);
    alert("Could not create PDF: " + error.message);
  }
}

// =====================================
// LOAD TABLES WITH QR CODES
// =====================================

async function loadTables() {
  const user = auth.currentUser;

  if (!user) return;

  tableList.innerHTML = "<p>Loading tables...</p>";

  try {
    const restaurantSnap = await getDoc(
      doc(db, "restaurants", user.uid)
    );

    const restaurantName = restaurantSnap.exists()
      ? restaurantSnap.data().restaurantName || "Restaurant"
      : "Restaurant";

    const snapshot = await getDocs(
      collection(db, "restaurants", user.uid, "tables")
    );

    tableList.innerHTML = "";

    if (snapshot.empty) {
      tableList.innerHTML =
        "<p>You haven't created any tables yet.</p>";
      return;
    }

    if (typeof QRCode === "undefined") {
      tableList.innerHTML =
        "<p>QR code library did not load. Please refresh the page.</p>";
      return;
    }

    snapshot.forEach(item => {
      const table = item.data();
      const tableName = table.name || "Unnamed table";

      const card = makeElement("article", "table-card");

      const title = makeElement("h3", "", tableName);

      const status = makeElement(
        "span",
        "table-status",
        table.status || "available"
      );

      const description = makeElement(
        "p",
        "",
        "Restaurant seating table"
      );

      const qrPreview = makeElement("div", "table-qr-preview");
      const qrDisplay = makeElement("div", "table-qr-image");

      qrPreview.appendChild(qrDisplay);

      const qrLink = createTableQRLink(user.uid, item.id);

      new QRCode(qrDisplay, {
        text: qrLink,
        width: 200,
        height: 200,
        colorDark: "#173d32",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.H
      });

      const actions = makeElement("div", "table-card-actions");

      const pdfButton = makeElement(
        "button",
        "table-pdf-button",
        "↓ Download QR as PDF"
      );

      pdfButton.type = "button";

      pdfButton.addEventListener("click", async function() {
        pdfButton.disabled = true;
        pdfButton.textContent = "Preparing PDF...";

        try {
          await downloadTablePDF(
            qrDisplay,
            tableName,
            restaurantName
          );
        } finally {
          pdfButton.disabled = false;
          pdfButton.textContent = "↓ Download QR as PDF";
        }
      });

      const deleteButton = makeElement(
        "button",
        "table-delete-button",
        "Delete"
      );

      deleteButton.type = "button";

      deleteButton.addEventListener("click", function() {
        window.deleteTable(item.id, tableName);
      });

      actions.append(pdfButton, deleteButton);

      card.append(
        title,
        status,
        description,
        qrPreview,
        actions
      );

      tableList.appendChild(card);
    });

  } catch (error) {
    console.error("Table loading error:", error);

    tableList.textContent =
      "Could not load tables: " + error.message;
  }
}

// =====================================
// DELETE TABLE
// =====================================

window.deleteTable = async function(tableId, tableName) {
  const user = auth.currentUser;

  if (!user) {
    alert("Please sign in first.");
    return;
  }

  if (!confirm("Are you sure you want to delete " + tableName + "?")) {
    return;
  }

  try {
    await deleteDoc(
      doc(db, "restaurants", user.uid, "tables", tableId)
    );

    alert("Table deleted successfully!");

    await loadTables();

  } catch (error) {
    console.error("Table deletion error:", error);
    alert("Could not delete table: " + error.message);
  }
};

// =====================================
// LIVE CUSTOMER ORDER STATUS
// =====================================

function stopCustomerOrderListener() {
  if (customerOrderUnsubscribe) {
    customerOrderUnsubscribe();
    customerOrderUnsubscribe = null;
  }
}

function listenForCustomerOrder(orderId) {
  stopCustomerOrderListener();

  currentCustomerOrderId = orderId;

  const statusElement =
    document.getElementById("customerLiveOrderStatus");

  if (statusElement) {
    statusElement.textContent = "Loading your order status...";
  }

  const orderRef = doc(
    db,
    "restaurants",
    customerRestaurantId,
    "orders",
    orderId
  );

  customerOrderUnsubscribe = onSnapshot(
    orderRef,
    function(snapshot) {
      if (!snapshot.exists()) {
        if (statusElement) {
          statusElement.textContent = "Order not found.";
        }
        return;
      }

      const order = snapshot.data();

      if (order.customerUid !== auth.currentUser?.uid) {
        if (statusElement) {
          statusElement.textContent = "This order is not available.";
        }
        stopCustomerOrderListener();
        return;
      }

      const statusLabels = {
        new: "Order received — waiting for the restaurant.",
        accepted: "Your order has been accepted!",
        preparing: "Your food is being prepared.",
        ready: "Your order is ready!",
        completed: "Your order has been completed. Thank you!"
      };

      if (statusElement) {
        statusElement.textContent =
          statusLabels[order.status] ||
          "Order status: " + order.status;
      }
    },
    function(error) {
      console.error("Customer order status error:", error);

      if (statusElement) {
        statusElement.textContent =
          "Could not load order status: " + error.message;
      }
    }
  );
}

// =====================================
// CUSTOMER MENU
// =====================================

async function loadCustomerMenu() {
  if (!customerPage) return;

  customerPage.hidden = false;

  customerFoodList.innerHTML =
    "<p>Loading restaurant menu...</p>";

  try {
    const publicRestaurantRef = doc(
      db,
      "publicRestaurants",
      customerRestaurantId
    );

    const publicRestaurantSnap =
      await getDoc(publicRestaurantRef);

    if (!publicRestaurantSnap.exists()) {
      throw new Error("This restaurant could not be found.");
    }

    const restaurant = publicRestaurantSnap.data();

    if (restaurant.status !== "active") {
      throw new Error("This restaurant is currently unavailable.");
    }

    customerRestaurantName.textContent =
      restaurant.restaurantName || "Restaurant Menu";

    // Find the table name.

    const tableRef = doc(
      db,
      "restaurants",
      customerRestaurantId,
      "tables",
      customerTableId
    );

    const tableSnap = await getDoc(tableRef);

    if (!tableSnap.exists()) {
      throw new Error("This table could not be found.");
    }

    customerTableNameValue =
      tableSnap.data().name || "Your table";

    customerTableName.textContent =
      customerTableNameValue;

    const savedOrderId = localStorage.getItem(
  `MENU_order_${customerRestaurantId}_${customerTableId}`
);

if (savedOrderId) {
  listenForCustomerOrder(savedOrderId);
}

    // Only load food items marked available.

    const foodQuery = query(
      collection(
        db,
        "restaurants",
        customerRestaurantId,
        "menuItems"
      ),
      where("available", "==", true)
    );

    const foodSnapshot = await getDocs(foodQuery);

    customerFoodList.innerHTML = "";

    if (foodSnapshot.empty) {
      customerFoodList.innerHTML =
        "<p>This restaurant has no available food items yet.</p>";
      return;
    }

    foodSnapshot.forEach(item => {
      const food = item.data();

      const card = makeElement(
        "article",
        "customer-food-card"
      );

      if (food.photoUrl) {
        const image = makeElement("img", "customer-food-image");

        image.src = food.photoUrl;
        image.alt = food.name || "Food";
        image.loading = "lazy";

        card.appendChild(image);
      }

      const details = makeElement("div", "customer-food-details");

      const name = makeElement(
        "h3",
        "",
        food.name || "Food item"
      );

      const description = makeElement(
        "p",
        "",
        food.description || ""
      );

      const price = makeElement(
        "strong",
        "",
        formatMoney(food.price)
      );

      const addButton = makeElement(
        "button",
        "customer-add-button",
        "Add to order"
      );

      addButton.type = "button";

      addButton.addEventListener("click", function() {
        addToCustomerCart(item.id, food);
      });

      details.append(name, description, price, addButton);
      card.appendChild(details);

      customerFoodList.appendChild(card);
    });

    renderCustomerCart();

  } catch (error) {
    console.error("Customer menu error:", error);

    customerFoodList.textContent =
      error.message || "Could not load this restaurant's menu.";
  }
}

// =====================================
// CUSTOMER CART
// =====================================

function addToCustomerCart(foodId, food) {
  if (customerSendingOrder) return;

  if (customerCart.has(foodId)) {
    const item = customerCart.get(foodId);
    item.quantity += 1;

    customerCart.set(foodId, item);

  } else {
    customerCart.set(foodId, {
  foodId,
  name: food.name || "Food item",
  price: Number(food.price || 0),
  photoUrl: food.photoUrl || "",
  quantity: 1
});
  }

  customerOrderMessage.textContent = "";

  renderCustomerCart();
}

function changeCustomerQuantity(foodId, change) {
  if (customerSendingOrder) return;

  const item = customerCart.get(foodId);

  if (!item) return;

  item.quantity += change;

  if (item.quantity <= 0) {
    customerCart.delete(foodId);
  } else {
    customerCart.set(foodId, item);
  }

  renderCustomerCart();
}

function getCustomerCartTotal() {
  let total = 0;

  customerCart.forEach(item => {
    total += item.price * item.quantity;
  });

  return total;
}

function renderCustomerCart() {
  if (!customerCartItems || !customerCartTotal) return;

  customerCartItems.innerHTML = "";

  if (customerCart.size === 0) {
    customerCartItems.innerHTML =
      "<p>Your order is empty.</p>";

    customerCartTotal.textContent = formatMoney(0);
    return;
  }

  customerCart.forEach(item => {
    const row = makeElement("div", "customer-cart-item");

    const details = makeElement("div");

    const name = makeElement("strong", "", item.name);

    const subtotal = makeElement(
      "p",
      "",
      formatMoney(item.price * item.quantity)
    );

    details.append(name, subtotal);

    const controls = makeElement("div", "customer-quantity-controls");

    const minus = makeElement("button", "", "−");
    minus.type = "button";

    minus.addEventListener("click", () => {
      changeCustomerQuantity(item.foodId, -1);
    });

    const quantity = makeElement(
      "span",
      "",
      String(item.quantity)
    );

    const plus = makeElement("button", "", "+");
    plus.type = "button";

    plus.addEventListener("click", () => {
      changeCustomerQuantity(item.foodId, 1);
    });

    controls.append(minus, quantity, plus);

    row.append(details, controls);

    customerCartItems.appendChild(row);
  });

  customerCartTotal.textContent =
    formatMoney(getCustomerCartTotal());
}

// =====================================
// SEND CUSTOMER ORDER
// =====================================

if (sendCustomerOrderButton) {
  sendCustomerOrderButton.addEventListener("click", async function() {
    if (customerSendingOrder) return;

    if (customerCart.size === 0) {
      customerOrderMessage.textContent =
        "Please add food to your order first.";
      return;
    }

    const total = getCustomerCartTotal();

    if (total <= 0) {
      customerOrderMessage.textContent =
        "Your order total is invalid.";
      return;
    }

    const orderItems = [];

    customerCart.forEach(item => {
  orderItems.push({
    foodId: item.foodId,
    name: item.name,
    price: item.price,
    photoUrl: item.photoUrl || "",
    quantity: item.quantity,
    subtotal: item.price * item.quantity
  });
});

    customerSendingOrder = true;

    sendCustomerOrderButton.disabled = true;
    sendCustomerOrderButton.textContent = "Sending order...";

    customerOrderMessage.style.color = "#173d32";
    customerOrderMessage.textContent =
      "Sending your order...";

    try {
      const customer = auth.currentUser;

      if (!customer || !customer.isAnonymous) {
        throw new Error("Customer authentication is not ready. Please refresh the page.");
      }

      const orderRef = await addDoc(
        collection(
          db,
          "restaurants",
          customerRestaurantId,
          "orders"
        ),
        {
          tableId: customerTableId,
          tableName: customerTableNameValue,
          customerUid: customer.uid,
          items: orderItems,
          total,
          note: customerOrderNote.value.trim(),
          status: "new",
          createdAt: serverTimestamp()
        }
      );

      localStorage.setItem(
        `MENU_order_${customerRestaurantId}_${customerTableId}`,
        orderRef.id
      );

      listenForCustomerOrder(orderRef.id);

      customerCart.clear();
      customerOrderNote.value = "";

      renderCustomerCart();

      customerOrderMessage.textContent =
        "Your order has been sent successfully!";

      customerOrderMessage.style.color = "#173d32";

    } catch (error) {
      console.error("Customer order error:", error);

      customerOrderMessage.style.color = "#c0392b";

      customerOrderMessage.textContent =
        "Could not send your order: " + error.message;

    } finally {
      customerSendingOrder = false;

      sendCustomerOrderButton.disabled = false;
      sendCustomerOrderButton.textContent = "Send Order";
    }
  });
}

// =====================================
// LIVE WAITER ORDERS
// =====================================

let currentOrders = [];

function stopOrdersListener() {
  if (currentOrdersUnsubscribe) {
    currentOrdersUnsubscribe();
    currentOrdersUnsubscribe = null;
  }

  currentOrders = [];
}

function startOrdersListener(restaurantId) {
  stopOrdersListener();

  if (!ordersList) return;

  ordersList.innerHTML = "<p>Waiting for customer orders...</p>";

  const ordersQuery = query(
    collection(db, "restaurants", restaurantId, "orders"),
    orderBy("createdAt", "desc")
  );

  currentOrdersUnsubscribe = onSnapshot(
    ordersQuery,
    function(snapshot) {
      currentOrders = snapshot.docs.map(orderDoc => ({
        id: orderDoc.id,
        ...orderDoc.data()
      }));

      renderCurrentOrders();

      renderKitchenOrders();

      updateDashboardStats(restaurantId);

      if (ordersMessage) {
        ordersMessage.textContent =
          currentOrders.length === 0
            ? "Waiting for customer orders..."
            : currentOrders.length + " order(s) received.";
      }

      // A simple alert sound for new orders.
      // Some phones require a user interaction before sound plays.

      if (snapshot.docChanges().some(change =>
        change.type === "added"
      )) {
        playOrderSound();
      }
    },
    function(error) {
      console.error("Live orders error:", error);

      ordersList.textContent =
        "Could not receive orders: " + error.message;
    }
  );
}

// =====================================
// NEW ORDER SOUND
// =====================================

function playOrderSound() {
  try {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) return;

    const audioContext = new AudioContextClass();

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = 880;

    gain.gain.value = 0.08;

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();

    oscillator.stop(audioContext.currentTime + 0.25);

    oscillator.onended = () => {
      audioContext.close();
    };

  } catch (error) {
    console.log("Order sound unavailable:", error);
  }
}

// =====================================
// DISPLAY ORDERS
// =====================================

function renderCurrentOrders() {
  if (!ordersList) return;

  ordersList.innerHTML = "";

  if (currentOrders.length === 0) {
    ordersList.innerHTML =
      "<p>No orders yet. New customer orders will appear here.</p>";
    return;
  }

  currentOrders.forEach(order => {
    const card = makeElement("article", "order-card");

    const header = makeElement("div", "order-card-header");

    const tableTitle = makeElement(
      "h3",
      "",
      order.tableName || "Restaurant table"
    );

    const status = makeElement(
      "span",
      "order-status",
      order.status || "new"
    );

    header.append(tableTitle, status);

    const itemsContainer = makeElement("div", "order-items");

    (order.items || []).forEach(item => {
  const itemRow = makeElement("div", "order-item");

  const itemDetails = makeElement("div", "order-item-details");

  if (item.photoUrl) {
    const image = makeElement("img", "order-item-image");
    image.src = item.photoUrl;
    image.alt = item.name || "Food picture";
    image.loading = "lazy";
    itemDetails.appendChild(image);
  }

  const itemName = makeElement(
    "span",
    "order-item-name",
    `${item.quantity} × ${item.name}`
  );

  const itemPrice = makeElement(
    "strong",
    "order-item-price",
    formatMoney(item.subtotal)
  );

  itemDetails.appendChild(itemName);
  itemRow.append(itemDetails, itemPrice);
  itemsContainer.appendChild(itemRow);
});

    const total = makeElement("div", "order-total");

    total.append(
      makeElement("span", "", "Order total"),
      makeElement("strong", "", formatMoney(order.total))
    );

    const note = makeElement(
      "div",
      "order-note",
      "Special instructions: " + (order.note || "None")
    );

    const actions = makeElement("div", "order-actions");

    const statuses = [
      { value: "accepted", label: "Accept" },
      { value: "preparing", label: "Preparing" },
      { value: "ready", label: "Ready" },
      { value: "completed", label: "Completed" }
    ];

    statuses.forEach(statusOption => {
      const button = makeElement(
        "button",
        "",
        statusOption.label
      );

      button.type = "button";

      button.disabled =
        order.status === statusOption.value ||
        order.status === "completed";

      button.addEventListener("click", () => {
        updateOrderStatus(order.id, statusOption.value, button);
      });

      actions.appendChild(button);
    });

    card.append(
      header,
      itemsContainer,
      total,
      note,
      actions
    );

    ordersList.appendChild(card);
  });
}


// =====================================
// DISPLAY KITCHEN ORDERS
// =====================================

function renderKitchenOrders() {
  const kitchenOrdersList =
    document.getElementById("kitchenOrdersList");

  if (!kitchenOrdersList) return;

  const activeOrders = currentOrders.filter(order =>
    ["new", "accepted", "preparing", "ready"].includes(order.status)
  );

  const newCount = activeOrders.filter(
    order => order.status === "new" || order.status === "accepted"
  ).length;

  const preparingCount = activeOrders.filter(
    order => order.status === "preparing"
  ).length;

  const readyCount = activeOrders.filter(
    order => order.status === "ready"
  ).length;

  document.getElementById("kitchenNewCount").textContent =
    newCount;

  document.getElementById("kitchenPreparingCount").textContent =
    preparingCount;

  document.getElementById("kitchenReadyCount").textContent =
    readyCount;

  const kitchenMessage =
    document.getElementById("kitchenMessage");

  kitchenMessage.textContent =
    activeOrders.length + " active kitchen order(s).";

  kitchenOrdersList.innerHTML = "";

  if (activeOrders.length === 0) {
    kitchenOrdersList.innerHTML =
      "<p>No active kitchen orders. New orders will appear here.</p>";
    return;
  }

  activeOrders.forEach(order => {
    const card = makeElement("article", "order-card");

    const heading = makeElement(
      "h3",
      "",
      order.tableName || "Restaurant table"
    );

    const status = makeElement(
      "span",
      "order-status",
      order.status
    );

    card.append(heading, status);

    (order.items || []).forEach(item => {
      const row = makeElement("div", "order-item");

      if (item.photoUrl) {
        const image = makeElement("img", "order-item-image");
        image.src = item.photoUrl;
        image.alt = item.name || "Food";
        row.appendChild(image);
      }

      const details = makeElement(
        "div",
        "order-item-details"
      );

      details.appendChild(
        makeElement(
          "strong",
          "",
          item.quantity + " × " + item.name
        )
      );

      row.appendChild(details);
      card.appendChild(row);
    });

    if (order.note) {
      card.appendChild(
        makeElement(
          "p",
          "order-note",
          "Special instructions: " + order.note
        )
      );
    }

    const actions = makeElement("div", "order-actions");

    if (
      order.status === "new" ||
      order.status === "accepted"
    ) {
      const prepareButton = makeElement(
        "button",
        "",
        "🍳 Start Preparing"
      );

      prepareButton.type = "button";

      prepareButton.addEventListener("click", () => {
        updateOrderStatus(
          order.id,
          "preparing",
          prepareButton
        );
      });

      actions.appendChild(prepareButton);
    }

    if (order.status === "preparing") {
      const readyButton = makeElement(
        "button",
        "",
        "✅ Mark as Ready"
      );

      readyButton.type = "button";

      readyButton.addEventListener("click", () => {
        updateOrderStatus(
          order.id,
          "ready",
          readyButton
        );
      });

      actions.appendChild(readyButton);
    }

    card.appendChild(actions);
    kitchenOrdersList.appendChild(card);
  });
}

// =====================================
// STAFF MANAGEMENT
// =====================================

async function loadStaff() {
  if (!auth.currentUser || auth.currentUser.isAnonymous) return;
  if (!staffList) return;

  staffList.innerHTML = "<p>Loading staff...</p>";

  try {
    const restaurantId = auth.currentUser.uid;

    const staffSnapshot = await getDocs(
      collection(db, "restaurants", restaurantId, "staff")
    );

    staffList.innerHTML = "";

    if (staffSnapshot.empty) {
      staffList.innerHTML = "<p>No staff members added yet.</p>";
      return;
    }

    staffSnapshot.forEach(staffDoc => {
      const staff = staffDoc.data();

      const card = makeElement("article", "order-card");

      card.appendChild(
        makeElement("h3", "", staff.name)
      );

      card.appendChild(
        makeElement("p", "", "Role: " + staff.role)
      );

      card.appendChild(
        makeElement("p", "", "Phone: " + (staff.phone || "Not provided"))
      );

      const deleteButton = makeElement(
        "button",
        "",
        "Remove staff"
      );

      deleteButton.type = "button";

      deleteButton.addEventListener("click", async function() {
        if (!confirm("Remove this staff member?")) return;

        try {
          await deleteDoc(
            doc(db, "restaurants", restaurantId, "staff", staffDoc.id)
          );

          loadStaff();
        } catch (error) {
          alert("Could not remove staff: " + error.message);
        }
      });

      card.appendChild(deleteButton);
      staffList.appendChild(card);
    });

  } catch (error) {
    console.error("Staff loading error:", error);
    staffList.innerHTML = "<p>Could not load staff members.</p>";
  }
}


// OPEN STAFF FORM

if (addStaffButton) {
  addStaffButton.addEventListener("click", function() {
    staffForm.reset();
    staffForm.hidden = false;

    document.getElementById("staffMessage").textContent = "";
  });
}


// CLOSE STAFF FORM

if (cancelStaffButton) {
  cancelStaffButton.addEventListener("click", function() {
    staffForm.reset();
    staffForm.hidden = true;
  });
}


// SAVE STAFF MEMBER

if (staffForm) {
  staffForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    if (!auth.currentUser || auth.currentUser.isAnonymous) {
      return;
    }

    const restaurantId = auth.currentUser.uid;

    const name = document.getElementById("staffName").value.trim();
    const role = document.getElementById("staffRole").value;
    const phone = document.getElementById("staffPhone").value.trim();

    const message = document.getElementById("staffMessage");

    if (!name || !role) {
      message.textContent = "Please enter a name and choose a role.";
      return;
    }

    const saveButton = staffForm.querySelector(
      'button[type="submit"]'
    );

    saveButton.disabled = true;
    message.textContent = "Saving staff member...";

    try {
      await addDoc(
        collection(db, "restaurants", restaurantId, "staff"),
        {
          name: name,
          role: role,
          phone: phone,
          status: "active",
          createdAt: serverTimestamp()
        }
      );

      message.textContent = "Staff member added successfully!";

      staffForm.reset();
      staffForm.hidden = true;

      await loadStaff();

    } catch (error) {
      console.error("Staff saving error:", error);
      message.textContent = "Could not save staff: " + error.message;

    } finally {
      saveButton.disabled = false;
    }
  });
}

// =====================================
// UPDATE ORDER STATUS
// =====================================

async function updateOrderStatus(orderId, newStatus, button) {
  const user = auth.currentUser;

  if (!user) return;

  button.disabled = true;

  try {
    await updateDoc(
      doc(
        db,
        "restaurants",
        user.uid,
        "orders",
        orderId
      ),
      {
        status: newStatus,
        updatedAt: serverTimestamp()
      }
    );

  } catch (error) {
    console.error("Order status error:", error);

    alert("Could not update order: " + error.message);

    button.disabled = false;
  }
}

// =====================================
// APPLICATION READY
// =====================================

console.log("MENU application loaded successfully.");
