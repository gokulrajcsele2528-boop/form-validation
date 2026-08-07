/* ============================================================
   CodeCheck — script.js
   A dependency-free, real-time form validation engine.
   Each rule below feeds both the inline field errors AND the
   live "validation console" panel on the right.
   ============================================================ */

const form = document.getElementById("regForm");
const consoleBody = document.getElementById("consoleBody");
const submitBtn = document.getElementById("submitBtn");
const successBanner = document.getElementById("successBanner");

/* ----------------------------------------------------------
   1. Validation rules — one function per field.
   Each returns { valid: bool, message: string } or, for fields
   with multiple checks, an array of { label, pass } checks.
   ---------------------------------------------------------- */

const NAME_RE = /^[A-Za-z][A-Za-z\s'.-]{2,49}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[6-9]\d{9}$/;
const GITHUB_RE = /^https:\/\/(www\.)?github\.com\/[A-Za-z0-9_-]+\/?$/;

function validateFullName(value) {
  if (!value) return { valid: false, message: "Name is required." };
  if (!NAME_RE.test(value.trim()))
    return { valid: false, message: "Min 3 letters, letters/spaces only." };
  return { valid: true, message: "" };
}

function validateEmail(value) {
  if (!value) return { valid: false, message: "Email is required." };
  if (!EMAIL_RE.test(value.trim()))
    return { valid: false, message: "Enter a valid email address." };
  return { valid: true, message: "" };
}

function validatePhone(value) {
  if (!value) return { valid: false, message: "Phone number is required." };
  if (!PHONE_RE.test(value.trim()))
    return { valid: false, message: "Enter a valid 10-digit mobile number." };
  return { valid: true, message: "" };
}

function validateAge(value) {
  if (!value) return { valid: false, message: "Age is required." };
  const n = Number(value);
  if (!Number.isInteger(n)) return { valid: false, message: "Age must be a whole number." };
  if (n < 16 || n > 60) return { valid: false, message: "Age must be between 16 and 60." };
  return { valid: true, message: "" };
}

function validateGithub(value) {
  // optional field — empty is valid
  if (!value.trim()) return { valid: true, message: "" };
  if (!GITHUB_RE.test(value.trim()))
    return { valid: false, message: "Use format: https://github.com/username" };
  return { valid: true, message: "" };
}

function passwordChecks(value) {
  return [
    { label: "at least 8 characters", pass: value.length >= 8 },
    { label: "an uppercase letter", pass: /[A-Z]/.test(value) },
    { label: "a lowercase letter", pass: /[a-z]/.test(value) },
    { label: "a number", pass: /[0-9]/.test(value) },
    { label: "a special character", pass: /[^A-Za-z0-9]/.test(value) },
  ];
}

function validatePassword(value) {
  const checks = passwordChecks(value);
  const allPass = checks.every((c) => c.pass);
  return {
    valid: allPass && value.length > 0,
    message: allPass || !value ? "" : "Password does not meet all requirements.",
    checks,
  };
}

function validateConfirmPassword(value, passwordValue) {
  if (!value) return { valid: false, message: "Please confirm your password." };
  if (value !== passwordValue) return { valid: false, message: "Passwords do not match." };
  return { valid: true, message: "" };
}

/* ----------------------------------------------------------
   2. Field registry — links each rule to its DOM elements
   ---------------------------------------------------------- */

const fieldEls = {
  fullName: document.getElementById("fullName"),
  email: document.getElementById("email"),
  phone: document.getElementById("phone"),
  age: document.getElementById("age"),
  github: document.getElementById("github"),
  password: document.getElementById("password"),
  confirmPassword: document.getElementById("confirmPassword"),
};

const touched = {}; // tracks whether user has interacted with a field
const results = {}; // latest validation result per field

function getWrapper(name) {
  return document.querySelector(`.field[data-field="${name}"]`);
}

function applyFieldUI(name, result) {
  const wrapper = getWrapper(name);
  const errorEl = wrapper.querySelector(".error-msg");
  const iconEl = wrapper.querySelector(".status-icon");

  wrapper.classList.remove("state-valid", "state-invalid");

  if (!touched[name]) {
    errorEl.textContent = "";
    iconEl.textContent = "";
    return;
  }

  if (result.valid) {
    wrapper.classList.add("state-valid");
    iconEl.textContent = "✓";
    errorEl.textContent = "";
  } else {
    wrapper.classList.add("state-invalid");
    iconEl.textContent = "✕";
    errorEl.textContent = result.message;
  }
}

function updatePasswordStrength(checks) {
  const passCount = checks.filter((c) => c.pass).length;
  const pct = (passCount / checks.length) * 100;
  const fill = document.getElementById("strengthFill");
  const label = document.getElementById("strengthLabel");

  fill.style.width = pct + "%";

  let color, text;
  if (passCount <= 2) { color = "var(--fail)"; text = "Weak"; }
  else if (passCount <= 4) { color = "var(--warn)"; text = "Medium"; }
  else { color = "var(--pass)"; text = "Strong"; }

  fill.style.background = color;
  label.textContent = document.getElementById("password").value
    ? `Strength: ${text}`
    : "Strength: —";
}

/* ----------------------------------------------------------
   3. Run all validations, update UI + console + submit state
   ---------------------------------------------------------- */

function runValidation() {
  results.fullName = validateFullName(fieldEls.fullName.value);
  results.email = validateEmail(fieldEls.email.value);
  results.phone = validatePhone(fieldEls.phone.value);
  results.age = validateAge(fieldEls.age.value);
  results.github = validateGithub(fieldEls.github.value);
  results.password = validatePassword(fieldEls.password.value);
  results.confirmPassword = validateConfirmPassword(
    fieldEls.confirmPassword.value,
    fieldEls.password.value
  );

  const termsChecked = document.getElementById("terms").checked;

  Object.keys(fieldEls).forEach((name) => applyFieldUI(name, results[name]));
  updatePasswordStrength(results.password.checks);
  renderConsole(termsChecked);

  const allValid =
    results.fullName.valid &&
    results.email.valid &&
    results.phone.valid &&
    results.age.valid &&
    results.github.valid &&
    results.password.valid &&
    results.confirmPassword.valid &&
    termsChecked;

  submitBtn.disabled = !allValid;
  submitBtn.classList.toggle("ready", allValid);

  return allValid;
}

/* ----------------------------------------------------------
   4. Live console — mirrors validation state like test output
   ---------------------------------------------------------- */

function consoleLine(status, text) {
  const mark = status === "pass" ? "✓" : status === "fail" ? "✕" : "○";
  return `<div class="console-line ${status}"><span class="mark">${mark}</span><span>${text}</span></div>`;
}

function renderConsole(termsChecked) {
  const lines = [];

  const simpleField = (name, label) => {
    if (!touched[name]) return consoleLine("warn", `${label} — awaiting input`);
    return consoleLine(
      results[name].valid ? "pass" : "fail",
      `${label} — ${results[name].valid ? "valid" : results[name].message}`
    );
  };

  lines.push(simpleField("fullName", "full_name"));
  lines.push(simpleField("email", "email"));
  lines.push(simpleField("phone", "phone"));
  lines.push(simpleField("age", "age"));
  lines.push(simpleField("github", "github_url (optional)"));

  if (touched.password) {
    results.password.checks.forEach((c) => {
      lines.push(consoleLine(c.pass ? "pass" : "fail", `password: ${c.label}`));
    });
  } else {
    lines.push(consoleLine("warn", "password — awaiting input"));
  }

  lines.push(simpleField("confirmPassword", "confirm_password"));
  lines.push(
    consoleLine(termsChecked ? "pass" : "warn", `terms_accepted — ${termsChecked ? "checked" : "not yet checked"}`)
  );

  const totalChecks = 6 + results.password.checks.length + 1; // approx display count
  const passedChecks = lines.filter((l) => l.includes('class="console-line pass"')).length;

  consoleBody.innerHTML =
    lines.join("") +
    `<div class="console-summary"><b>${passedChecks}</b> checks passing right now. Fill every field to unlock submit.</div>`;
}

/* ----------------------------------------------------------
   5. Wire up events
   ---------------------------------------------------------- */

Object.keys(fieldEls).forEach((name) => {
  const el = fieldEls[name];
  el.addEventListener("input", () => {
    touched[name] = true;
    runValidation();
  });
  el.addEventListener("blur", () => {
    touched[name] = true;
    runValidation();
  });
});

document.getElementById("terms").addEventListener("change", runValidation);

form.addEventListener("submit", (e) => {
  e.preventDefault();
  // mark everything touched so any missed field shows its error
  Object.keys(fieldEls).forEach((name) => (touched[name] = true));
  const ok = runValidation();

  if (ok) {
    successBanner.classList.add("show");
    document.getElementById("successName").textContent = fieldEls.fullName.value.trim();
    form.querySelectorAll("input").forEach((i) => (i.disabled = true));
    submitBtn.textContent = "✓ submitted";
  }
});

// initial render (all fields idle)
renderConsole(false);
