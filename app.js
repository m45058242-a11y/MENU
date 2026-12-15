
import { auth, db } from "./firebase.js";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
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
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// =====================================
// CLOUDINARY SETTINGS
// =====================================

const CLOUDINARY_CLOUD_NAME = "xo2rophp";
const CLOUDINARY_UPLOAD_PRESET = "menu_food_photos";

// =====================================
// PUBLIC MENU WEBSITE ADDRESS
// =====================================

const MENU_WEBSITE =
  "https://m45058242-a11y.github.io/MENU/";

// =====================================
// GET HTML ELEMENTS
// =====================================

const authForm = document.getElementById("authForm");
const authMessage = document.getElementById("authMessage");

const dashboard = document.getElementById("dashboard");
const dashboardHome = document.getElementById("dashboardHome");
const menuManagement = document.getElementById("menuManagement");
const tablesManagement = document.getElementById("tablesManagement");

const foodForm = document.getElementById("foodForm");
const foodList = document.getElementById("foodList");
const foodMessage = document.getElementById("foodMessage");

const menuManagementButton =
  document.getElementById("menuManagementButton");

const tablesManagementButton =
  document.getElementById("tablesManagementButton");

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

// =====================================
// AUTHENTICATION MODE
// =====================================

window.setAuthMode = function(mode) {
  currentMode = mode;
};

// =====================================
// SHOW LANDING PAGE OR DASHBOARD
// =====================================

function showPage(isLoggedIn) {
  const landingSections = document.querySelectorAll(
    ".hero, .intro, .features, .final-cta"
  );

  landingSections.forEach(section => {
    section.hidden = isLoggedIn;
  });

  const footer = document.querySelector("footer");
  if (footer) footer.hidden = isLoggedIn;

  if (dashboard) dashboard.hidden = !isLoggedIn;

  const navLinks = document.querySelector(".nav-links");
  const navActions = document.querySelector(".nav-actions");
  const menuToggle = document.querySelector(".menu-toggle");

  if (navLinks) navLinks.hidden = isLoggedIn;
  if (navActions) navActions.hidden = isLoggedIn;
  if (menuToggle) menuToggle.hidden = isLoggedIn;

  if (!isLoggedIn && window.showDashboard) {
    window.showDashboard();
  }
}

// =====================================
// LOAD RESTAURANT AFTER SIGN IN
// =====================================

onAuthStateChanged(auth, async function(user) {
  showPage(!!user);

  if (!user) return;

  try {
    const restaurantRef = doc(db, "restaurants", user.uid);
    const restaurantSnap = await getDoc(restaurantRef);

    const restaurantName = restaurantSnap.exists()
      ? restaurantSnap.data().restaurantName || user.email
      : user.email || "Your restaurant";

    document.getElementById("dashboardRestaurantName").textContent =
      restaurantName;

  } catch (error) {
    console.error("Restaurant loading error:", error);

    document.getElementById("dashboardRestaurantName").textContent =
      user.email || "Your restaurant";
  }

  if (window.closeAuth) {
    window.closeAuth();
  }
});

// =====================================
// REGISTER AND SIGN IN
// =====================================

authForm.addEventListener("submit", async function(event) {
  event.preventDefault();

  const name = document.getElementById("restaurantName").value.trim();
  const email = document.getElementById("ownerEmail").value.trim();
  const password = document.getElementById("ownerPassword").value;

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

      await setDoc(doc(db, "restaurants", result.user.uid), {
        restaurantName: name,
        email: email,
        ownerUid: result.user.uid,
        createdAt: serverTimestamp(),
        status: "active"
      });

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
        "Firebase denied this request. Check your Firestore permissions.";

    } else {
      authMessage.textContent =
        error.message || "Something went wrong.";
    }
  }
});

// =====================================
// SIGN OUT
// =====================================

window.logout = async function() {
  try {
    await signOut(auth);
  } catch (error) {
    console.error(error);
    alert("Could not sign out: " + error.message);
  }
};

// =====================================
// OPEN MENU MANAGEMENT
// =====================================

menuManagementButton.addEventListener("click", function() {
  dashboardHome.hidden = true;
  menuManagement.hidden = false;
  tablesManagement.hidden = true;

  foodForm.hidden = true;

  loadFoodItems();
});

// =====================================
// OPEN TABLE MANAGEMENT
// =====================================

if (tablesManagementButton) {
  tablesManagementButton.addEventListener("click", function() {
    dashboardHome.hidden = true;
    menuManagement.hidden = true;
    tablesManagement.hidden = false;

    foodForm.hidden = true;
    tableForm.hidden = true;

    loadTables();
  });
}

// =====================================
// RETURN TO DASHBOARD
// =====================================

window.showDashboard = function() {
  menuManagement.hidden = true;

  if (tablesManagement) {
    tablesManagement.hidden = true;
  }

  dashboardHome.hidden = false;
  foodForm.hidden = true;

  if (tableForm) {
    tableForm.hidden = true;
  }
};

// =====================================
// RESET PHOTO AND EDITING INFORMATION
// =====================================

function resetFoodEditor() {
  editingFoodId = null;
  existingPhotoUrl = "";
  existingPhotoPublicId = "";
  removeExistingPhoto = false;

  clearFoodPhoto();
}

// =====================================
// OPEN NEW FOOD FORM
// =====================================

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

// =====================================
// CLOSE FOOD FORM
// =====================================

window.closeFoodForm = function() {
  foodForm.hidden = true;
  resetFoodEditor();
};

// =====================================
// OPEN CAMERA
// =====================================

window.openFoodCamera = function() {
  foodCameraInput.click();
};

// =====================================
// OPEN PHONE GALLERY
// =====================================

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

foodCameraInput.addEventListener("change", handleFoodPhoto);
foodGalleryInput.addEventListener("change", handleFoodPhoto);

// =====================================
// CLEAR SELECTED PHOTO
// =====================================

function clearFoodPhoto() {
  selectedFoodPhoto = null;

  foodCameraInput.value = "";
  foodGalleryInput.value = "";

  foodPhotoPreview.src = "";
  foodPhotoPreviewContainer.hidden = true;

  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = null;
  }
}

// =====================================
// REMOVE PHOTO
// =====================================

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
// UPLOAD PHOTO TO CLOUDINARY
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

foodForm.addEventListener("submit", async function(event) {
  event.preventDefault();

  const user = auth.currentUser;

  if (!user) {
    foodMessage.style.color = "#c0392b";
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
      const foodRef = doc(
        db,
        "restaurants",
        user.uid,
        "menuItems",
        editingFoodId
      );

      await updateDoc(foodRef, {
        ...foodData,
        updatedAt: serverTimestamp()
      });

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

    setTimeout(() => {
      foodForm.hidden = true;
      foodMessage.textContent = "";
      saveButton.textContent = "Save food item";
    }, 1200);

  } catch (error) {
    console.error("Food saving error:", error);

    foodMessage.style.color = "#c0392b";

    if (error.code === "permission-denied") {
      foodMessage.textContent =
        "Firestore permission denied. Check your Firestore rules.";
    } else {
      foodMessage.textContent =
        "Could not save food item: " + error.message;
    }

  } finally {
    saveButton.disabled = false;
  }
});

// =====================================
// DELETE FOOD ITEM
// =====================================

window.deleteFoodItem = async function(foodId) {
  const user = auth.currentUser;

  if (!user) {
    alert("Please sign in first.");
    return;
  }

  const confirmed = confirm(
    "Are you sure you want to delete this food item?"
  );

  if (!confirmed) return;

  try {
    const foodRef = doc(
      db,
      "restaurants",
      user.uid,
      "menuItems",
      foodId
    );

    await deleteDoc(foodRef);

    alert("Food item deleted successfully!");

    await loadFoodItems();

  } catch (error) {
    console.error("Food deletion error:", error);

    if (error.code === "permission-denied") {
      alert("You do not have permission to delete this food item.");
    } else {
      alert("Could not delete food item: " + error.message);
    }
  }
};

// =====================================
// LOAD FOOD ITEMS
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

      const card = document.createElement("article");
      card.className = "stat-card food-item-card";

      if (food.photoUrl) {
        const image = document.createElement("img");
        image.src = food.photoUrl;
        image.alt = food.name || "Food picture";
        image.className = "food-item-image";
        image.loading = "lazy";
        card.appendChild(image);
      }

      const title = document.createElement("h3");
      title.textContent = food.name || "Unnamed food";

      const category = document.createElement("p");
      category.textContent = food.category || "Uncategorized";

      const price = document.createElement("h2");
      price.textContent =
        "GH₵" + Number(food.price || 0).toFixed(2);

      const description = document.createElement("p");
      description.className = "food-description";
      description.textContent = food.description || "";

      const actions = document.createElement("div");
      actions.className = "food-item-actions";

      const editButton = document.createElement("button");
      editButton.type = "button";
      editButton.className = "food-edit-button";
      editButton.textContent = "✏️ Edit";

      editButton.addEventListener("click", () => {
        window.editFoodItem(item.id);
      });

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "food-delete-button";
      deleteButton.textContent = "🗑️ Delete";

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

    if (error.code === "permission-denied") {
      foodList.innerHTML =
        "<p>Firestore permission denied. Check your Firestore rules.</p>";
    } else {
      foodList.textContent =
        "Could not load food items: " + error.message;
    }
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

// =====================================
// CREATE PUBLIC TABLE QR LINK
// =====================================

function createTableQRLink(restaurantId, tableId) {
  return (
    MENU_WEBSITE +
    "?restaurant=" + encodeURIComponent(restaurantId) +
    "&table=" + encodeURIComponent(tableId)
  );
}

// =====================================
// SAVE NEW TABLE
// =====================================

tableForm.addEventListener("submit", async function(event) {
  event.preventDefault();

  const user = auth.currentUser;

  if (!user) {
    tableMessage.style.color = "#c0392b";
    tableMessage.textContent = "Please sign in first.";
    return;
  }

  const name = tableNameInput.value.trim();

  if (!name) {
    tableMessage.style.color = "#c0392b";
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

    tableMessage.textContent = "Table created successfully!";

    tableForm.reset();

    await loadTables();

    setTimeout(() => {
      tableForm.hidden = true;
      tableMessage.textContent = "";
    }, 1000);

  } catch (error) {
    console.error("Table saving error:", error);

    tableMessage.style.color = "#c0392b";

    if (error.code === "permission-denied") {
      tableMessage.textContent =
        "Firebase permission denied. Check your tables rules.";
    } else {
      tableMessage.textContent =
        "Could not save table: " + error.message;
    }

  } finally {
    saveButton.disabled = false;
  }
});

// =====================================
// GET QR IMAGE FOR PDF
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
// DOWNLOAD TABLE QR AS PDF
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

    pdf.addImage(
      qrImage,
      "PNG",
      qrX,
      100,
      qrSize,
      qrSize
    );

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

    const safeName = tableName.replace(
      /[^a-z0-9-_]/gi,
      "-"
    );

    pdf.save("MENU-" + safeName + "-QR.pdf");

  } catch (error) {
    console.error("PDF download error:", error);
    alert("Could not create PDF: " + error.message);
  }
}

// =====================================
// LOAD TABLES WITH INLINE QR CODES
// =====================================

async function loadTables() {
  const user = auth.currentUser;

  if (!user) return;

  tableList.innerHTML = "<p>Loading tables...</p>";

  try {
    const restaurantRef = doc(
      db,
      "restaurants",
      user.uid
    );

    const restaurantSnap = await getDoc(restaurantRef);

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

      const card = document.createElement("article");
      card.className = "table-card";

      const title = document.createElement("h3");
      title.textContent = tableName;

      const status = document.createElement("span");
      status.className = "table-status";
      status.textContent = table.status || "available";

      const description = document.createElement("p");
      description.textContent = "Restaurant seating table";

      const qrPreview = document.createElement("div");
      qrPreview.className = "table-qr-preview";

      const qrDisplay = document.createElement("div");
      qrDisplay.className = "table-qr-image";

      qrPreview.appendChild(qrDisplay);

      const qrLink = createTableQRLink(
        user.uid,
        item.id
      );

      new QRCode(qrDisplay, {
        text: qrLink,
        width: 200,
        height: 200,
        colorDark: "#173d32",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.H
      });

      const actions = document.createElement("div");
      actions.className = "table-card-actions";

      const pdfButton = document.createElement("button");
      pdfButton.type = "button";
      pdfButton.className = "table-pdf-button";
      pdfButton.textContent = "↓ Download QR as PDF";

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

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "table-delete-button";
      deleteButton.textContent = "Delete";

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

    if (error.code === "permission-denied") {
      tableList.innerHTML =
        "<p>Firebase permission denied. Check your Firestore rules.</p>";
    } else {
      tableList.textContent =
        "Could not load tables: " + error.message;
    }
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

  const confirmed = confirm(
    "Are you sure you want to delete " + tableName + "?"
  );

  if (!confirmed) return;

  try {
    await deleteDoc(
      doc(db, "restaurants", user.uid, "tables", tableId)
    );

    alert("Table deleted successfully!");

    await loadTables();

  } catch (error) {
    console.error("Table deletion error:", error);

    if (error.code === "permission-denied") {
      alert("Firebase permission denied. Check the tables rule.");
    } else {
      alert("Could not delete table: " + error.message);
    }
  }
};

// =====================================
// APPLICATION READY
// =====================================

console.log("MENU application loaded successfully.");
