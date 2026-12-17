const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwxcsWrZ3A-FmQ5J_lbTV--LjeICvOS4YLEmD169Z_SeCIK6wvIBU9w3xRCY9nZoqOM/exec";

function cleanPhone(value) {
  return String(value || "").replace(/\D/g, "").slice(-10);
}

function setMessage(id, text, ok = false) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = text;
  el.style.color = ok ? "#16733a" : "#a00000";
}

async function login() {
  const dobElement = document.getElementById("dob");
  const whatsappElement = document.getElementById("whatsapp");

  if (!dobElement || !whatsappElement) {
    alert("Login form could not be loaded.");
    return;
  }

  const dobInput = dobElement.value.trim();
  const whatsapp = cleanPhone(whatsappElement.value);
  const dobParts = dobInput.split("/");

  if (
    dobParts.length !== 3 ||
    dobParts[0].length !== 2 ||
    dobParts[1].length !== 2 ||
    dobParts[2].length !== 4
  ) {
    setMessage(
      "login-message",
      "Please enter Date of Birth in DD/MM/YYYY format."
    );
    return;
  }

  const dob = dobParts[2] + "-" + dobParts[1] + "-" + dobParts[0];

  if (whatsapp.length !== 10) {
    setMessage(
      "login-message",
      "Please enter a valid 10-digit WhatsApp number."
    );
    return;
  }

  setMessage("login-message", "Checking...");

  try {
    const url =
      APPS_SCRIPT_URL +
      "?action=login" +
      "&dob=" + encodeURIComponent(dob) +
      "&whatsapp=" + encodeURIComponent(whatsapp);

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error("Server returned " + response.status);
    }

    const data = await response.json();

    if (data.success) {
      localStorage.setItem("studentDOB", dob);
      localStorage.setItem("studentWhatsapp", whatsapp);
      localStorage.setItem("studentName", data.name || "Student");
      window.location.href = "welcome.html";
      return;
    }

    if (data.error === "not_registered") {
      const registerBox = document.getElementById("register-highlight");
      if (registerBox) {
        registerBox.style.display = "block";
      }
      setMessage(
        "login-message",
        "⚠ You are not registered yet. Please register first."
      );
      return;
    }

    if (data.error === "wrong_dob") {
      setMessage(
        "login-message",
        "The Date of Birth does not match your registered details."
      );
      return;
    }

    setMessage(
      "login-message",
      data.message || "Unable to login. Please try again."
    );

  } catch (error) {
    console.error("Login error:", error);
    setMessage(
      "login-message",
      "Unable to connect to the registration database."
    );
  }
}

async function submitRegistration(event) {
  event.preventDefault();

  const form = event.target;
  const data = new FormData(form);
  const phone = cleanPhone(data.get("whatsapp"));

  if (phone.length !== 10) {
    setMessage(
      "registration-message",
      "Please enter a valid 10-digit WhatsApp number."
    );
    return;
  }

  const dob = `${data.get("dobYear")}-${data.get("dobMonth")}-${data.get("dobDay")}`;

  const payload = new URLSearchParams({
    action: "register",
    firstName: data.get("firstName"),
    middleName: data.get("middleName"),
    lastName: data.get("lastName"),
    gender: data.get("gender"),
    dob: dob,
    whatsapp: phone,
    address: data.get("address")
  });

  if (APPS_SCRIPT_URL.startsWith("PASTE_")) {
    setMessage(
      "registration-message",
      "The website is ready, but the Google Apps Script URL has not been added yet."
    );
    return;
  }

  setMessage("registration-message", "Submitting...");

  try {
    const response = await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      body: payload
    });

    const result = await response.json();

    if (result.success) {
      form.reset();
      localStorage.setItem("registrationSuccess", "true");
      window.location.href = "index.html";
      return;
    } else {
      setMessage(
        "registration-message",
        result.message || "Registration failed."
      );
    }

  } catch (e) {
    console.error("Registration error:", e);
    setMessage(
      "registration-message",
      "Unable to submit. Please check the Apps Script setup."
    );
  }
}

function openDOBPicker() {
  const picker = document.getElementById("dobPicker");
  if (!picker) return;

  if (typeof picker.showPicker === "function") {
    picker.showPicker();
  } else {
    picker.click();
  }
}

document.addEventListener("DOMContentLoaded", function () {
  // Show registration confirmation banner after redirect from registration.html
  if (localStorage.getItem("registrationSuccess") === "true") {
    const banner = document.getElementById("registration-success-banner");
    if (banner) {
      banner.style.display = "block";
    }
    localStorage.removeItem("registrationSuccess");
  }

  const dobInput = document.getElementById("dob");
  const dobPicker = document.getElementById("dobPicker");

  if (!dobInput || !dobPicker) return;

  dobPicker.addEventListener("change", function () {
    if (!this.value) return;
    const parts = this.value.split("-");
    dobInput.value = `${parts[2]}/${parts[1]}/${parts[0]}`;
  });

  dobInput.addEventListener("input", function () {
    let value = this.value.replace(/\D/g, "").slice(0, 8);

    if (value.length > 4) {
      value =
        value.substring(0, 2) +
        "/" +
        value.substring(2, 4) +
        "/" +
        value.substring(4);
    } else if (value.length > 2) {
      value =
        value.substring(0, 2) +
        "/" +
        value.substring(2);
    }

    this.value = value;
  });
});
