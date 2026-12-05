// validation.js: the browser-side rules for the property form (FR7).
// They are the SAME rules and the SAME messages as server/validation.js.
// The server checks again on every POST and PUT, because the browser can never be trusted.

export const GENDER_POLICIES = ["Male Only", "Female Only", "Mixed"];
export const STATUSES = ["Pending", "Approved", "Rejected"];

const MAX_INT = 2147483647; // largest value of a PostgreSQL INT column

// A new property starts with the same defaults as the database (Mixed, Pending).
export const EMPTY_FORM = {
  owner_id: "",
  campus_id: "",
  name: "",
  address: "",
  latitude: "",
  longitude: "",
  landmark_directions: "",
  rules: "",
  curfew: "",
  gender_policy: "Mixed",
  description: "",
  status: "Pending",
};

// True for a positive whole number written as text: "1", "42". False for "0", "-1", "1.5", "abc", "".
export function isValidId(text) {
  if (typeof text !== "string" || !/^[1-9]\d*$/.test(text)) return false;
  const n = Number(text);
  return Number.isSafeInteger(n) && n <= MAX_INT;
}

function isBlank(value) {
  return value === undefined || value === null || String(value).trim() === "";
}

// values: the form's fields, all as text. Returns { fieldName: "message" } (empty object = valid).
export function validateForm(values) {
  const errors = {};

  for (const [field, label] of [["owner_id", "Owner"], ["campus_id", "Campus"]]) {
    if (isBlank(values[field])) errors[field] = `${label} is required`;
    else if (!isValidId(String(values[field]).trim())) errors[field] = `Please select a valid ${label.toLowerCase()}`;
  }

  const textFields = [
    ["name", "Name", 150, true],
    ["address", "Address", 255, true],
    ["landmark_directions", "Landmark and directions", 2000, false],
    ["rules", "Rules", 2000, false],
    ["description", "Description", 2000, false],
  ];
  for (const [field, label, max, required] of textFields) {
    const text = String(values[field] ?? "").trim();
    if (text === "") {
      if (required) errors[field] = `${label} is required`;
    } else if (text.length > max) {
      errors[field] = `${label} must be ${max} characters or fewer`;
    }
  }

  for (const [field, label, limit] of [["latitude", "Latitude", 90], ["longitude", "Longitude", 180]]) {
    if (isBlank(values[field])) {
      errors[field] = `${label} is required`;
      continue;
    }
    const text = String(values[field]).trim();
    const n = /^-?\d+(\.\d+)?$/.test(text) ? Number(text) : null;
    if (n === null || n < -limit || n > limit) {
      errors[field] = `${label} must be a number between -${limit} and ${limit}`;
    }
  }

  // Curfew is optional. A time input gives "HH:MM".
  if (!isBlank(values.curfew) && !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(String(values.curfew).trim())) {
    errors.curfew = "Curfew must be a valid time (HH:MM, for example 22:00)";
  }

  for (const [field, label, allowed] of [
    ["gender_policy", "Gender policy", GENDER_POLICIES],
    ["status", "Status", STATUSES],
  ]) {
    if (isBlank(values[field])) errors[field] = `${label} is required`;
    else if (!allowed.includes(String(values[field]).trim())) errors[field] = `${label} must be one of: ${allowed.join(", ")}`;
  }

  return errors;
}

function blankToNull(value) {
  const text = String(value ?? "").trim();
  return text === "" ? null : text;
}

// Turns the form's text values into the JSON body the API expects (numbers as numbers, empty optionals as null).
// Call it only after validateForm() found no errors.
export function toPayload(values) {
  return {
    owner_id: Number(values.owner_id),
    campus_id: Number(values.campus_id),
    name: String(values.name).trim(),
    address: String(values.address).trim(),
    latitude: Number(String(values.latitude).trim()),
    longitude: Number(String(values.longitude).trim()),
    landmark_directions: blankToNull(values.landmark_directions),
    rules: blankToNull(values.rules),
    curfew: blankToNull(values.curfew),
    gender_policy: values.gender_policy,
    description: blankToNull(values.description),
    status: values.status,
  };
}

// Turns a property from the API into the form's text values (for the Edit form).
export function propertyToForm(property) {
  const text = (value) => (value === null || value === undefined ? "" : String(value));
  return {
    owner_id: text(property.owner_id),
    campus_id: text(property.campus_id),
    name: text(property.name),
    address: text(property.address),
    latitude: text(property.latitude),
    longitude: text(property.longitude),
    landmark_directions: text(property.landmark_directions),
    rules: text(property.rules),
    curfew: text(property.curfew),
    gender_policy: text(property.gender_policy),
    description: text(property.description),
    status: text(property.status),
  };
}
