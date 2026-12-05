// validation.js: the server-side rules for a property (SR3, SR6, FR7).
// These are the same rules the React form checks, but the server never trusts the browser.
// No Express or database code in here, so every rule is easy to test and to explain.

export const GENDER_POLICIES = ["Male Only", "Female Only", "Mixed"];
export const STATUSES = ["Pending", "Approved", "Rejected"];

const MAX_INT = 2147483647; // largest value of a PostgreSQL INT column

// SR6: the :id from the URL must be a positive whole number BEFORE it reaches SQL.
// Returns the number, or null if the text is not a valid ID ("abc", "0", "-1", "1.5", "1e3", "01"...).
export function parseId(value) {
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) return null;
  const n = Number(value);
  return Number.isSafeInteger(n) && n <= MAX_INT ? n : null;
}

// Body values can be JSON numbers (5) or numeric text ("5") coming from a form.
function toId(value) {
  if (typeof value === "number") {
    return Number.isInteger(value) && value >= 1 && value <= MAX_INT ? value : null;
  }
  return parseId(value);
}

function toNumber(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string" && /^-?\d+(\.\d+)?$/.test(value.trim())) return Number(value.trim());
  return null;
}

function isBlank(value) {
  return value === undefined || value === null || (typeof value === "string" && value.trim() === "");
}

// Checks one text column. Empty optional text is stored as NULL.
function checkText(body, field, label, rules, values, add) {
  const raw = body[field];
  if (isBlank(raw)) {
    if (rules.required) add(field, `${label} is required`);
    values[field] = null;
    return;
  }
  if (typeof raw !== "string") {
    add(field, `${label} must be text`);
    return;
  }
  const text = raw.trim();
  if (text.length > rules.max) {
    add(field, `${label} must be ${rules.max} characters or fewer`);
    return;
  }
  values[field] = text;
}

function checkCoordinate(body, field, label, limit, values, add) {
  if (isBlank(body[field])) {
    add(field, `${label} is required`);
    return;
  }
  const n = toNumber(body[field]);
  if (n === null || n < -limit || n > limit) {
    add(field, `${label} must be a number between -${limit} and ${limit}`);
    return;
  }
  values[field] = n;
}

function checkChoice(body, field, label, allowed, values, add) {
  if (isBlank(body[field])) {
    add(field, `${label} is required`);
    return;
  }
  if (typeof body[field] !== "string" || !allowed.includes(body[field].trim())) {
    add(field, `${label} must be one of: ${allowed.join(", ")}`);
    return;
  }
  values[field] = body[field].trim();
}

function checkId(body, field, label, values, add) {
  if (isBlank(body[field])) {
    add(field, `${label} is required`);
    return;
  }
  const id = toId(body[field]);
  if (id === null) {
    add(field, `Please select a valid ${label.toLowerCase()}`);
    return;
  }
  values[field] = id;
}

// Validates the body of POST and PUT /api/properties.
// Returns { errors, values }:
//   errors = [{ field, message }, ...]  (empty when everything is fine)
//   values = the cleaned data to give to the SQL query (trimmed text, real numbers, null for empty optionals)
// Only the columns of the properties table are read; any extra field in the body is ignored.
export function validateProperty(body) {
  const errors = [];
  const add = (field, message) => errors.push({ field, message });

  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    add("body", "Request body must be a JSON object");
    return { errors, values: null };
  }

  const values = {};

  checkId(body, "owner_id", "Owner", values, add);
  checkId(body, "campus_id", "Campus", values, add);

  checkText(body, "name", "Name", { required: true, max: 150 }, values, add);
  checkText(body, "address", "Address", { required: true, max: 255 }, values, add);

  checkCoordinate(body, "latitude", "Latitude", 90, values, add);
  checkCoordinate(body, "longitude", "Longitude", 180, values, add);

  // These three are TEXT columns in the database (no length limit there); 2000 is an app-level limit.
  checkText(body, "landmark_directions", "Landmark and directions", { required: false, max: 2000 }, values, add);
  checkText(body, "rules", "Rules", { required: false, max: 2000 }, values, add);
  checkText(body, "description", "Description", { required: false, max: 2000 }, values, add);

  // Curfew is optional. It must be a real time like 22:00 (seconds are accepted but dropped).
  if (isBlank(body.curfew)) {
    values.curfew = null;
  } else if (typeof body.curfew === "string" && /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(body.curfew.trim())) {
    values.curfew = body.curfew.trim().slice(0, 5);
  } else {
    add("curfew", "Curfew must be a valid time (HH:MM, for example 22:00)");
  }

  checkChoice(body, "gender_policy", "Gender policy", GENDER_POLICIES, values, add);
  checkChoice(body, "status", "Status", STATUSES, values, add);

  return { errors, values };
}
