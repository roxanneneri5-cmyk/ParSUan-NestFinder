// Run with: npm test   (uses Node's built-in test runner; no extra packages)
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseId, validateProperty } from "../validation.js";

const validBody = () => ({
  owner_id: 1,
  campus_id: 1,
  name: "  Sunrise Boarding House  ",
  address: "Sample Street 1, Goa, Camarines Sur",
  latitude: 13.7015,
  longitude: 123.499,
  landmark_directions: "Beside the chapel",
  rules: "No smoking inside.",
  curfew: "22:00",
  gender_policy: "Mixed",
  description: "Boarding house near the campus gate.",
  status: "Approved",
});

const fieldsOf = (body) => validateProperty(body).errors.map((e) => e.field);

test("parseId accepts positive whole numbers only (SR6)", () => {
  assert.equal(parseId("1"), 1);
  assert.equal(parseId("42"), 42);
  assert.equal(parseId("2147483647"), 2147483647);
  for (const bad of ["0", "-1", "1.5", "abc", "", " 5", "5 ", "1e3", "01", "0x10", "2147483648",
                     "99999999999999999999", "1; DROP TABLE properties", undefined, null, 5, ["1"], {}]) {
    assert.equal(parseId(bad), null, `should reject ${JSON.stringify(bad)}`);
  }
});

test("a valid body passes and is cleaned", () => {
  const { errors, values } = validateProperty(validBody());
  assert.deepEqual(errors, []);
  assert.equal(values.name, "Sunrise Boarding House"); // trimmed
  assert.equal(values.curfew, "22:00");
});

test("numeric text from a form becomes numbers; seconds in curfew are dropped", () => {
  const body = { ...validBody(), owner_id: "2", campus_id: "1", latitude: "13.70", longitude: "123.5", curfew: "21:30:00" };
  const { errors, values } = validateProperty(body);
  assert.deepEqual(errors, []);
  assert.equal(values.owner_id, 2);
  assert.equal(values.latitude, 13.7);
  assert.equal(values.curfew, "21:30");
});

test("empty optional fields become null", () => {
  const body = { ...validBody(), landmark_directions: "", rules: "   ", description: undefined, curfew: "" };
  const { errors, values } = validateProperty(body);
  assert.deepEqual(errors, []);
  assert.equal(values.landmark_directions, null);
  assert.equal(values.rules, null);
  assert.equal(values.description, null);
  assert.equal(values.curfew, null);
});

test("every required field is reported when missing", () => {
  const fields = fieldsOf({});
  for (const f of ["owner_id", "campus_id", "name", "address", "latitude", "longitude", "gender_policy", "status"]) {
    assert.ok(fields.includes(f), `${f} should be required`);
  }
  assert.ok(!fields.includes("curfew") && !fields.includes("rules"), "optional fields are not required");
});

test("blank (spaces only) required text is rejected", () => {
  assert.deepEqual(fieldsOf({ ...validBody(), name: "   " }), ["name"]);
});

test("length limits", () => {
  assert.deepEqual(fieldsOf({ ...validBody(), name: "a".repeat(151) }), ["name"]);
  assert.deepEqual(fieldsOf({ ...validBody(), name: "a".repeat(150) }), []);
  assert.deepEqual(fieldsOf({ ...validBody(), address: "a".repeat(256) }), ["address"]);
  assert.deepEqual(fieldsOf({ ...validBody(), description: "a".repeat(2001) }), ["description"]);
});

test("latitude and longitude ranges", () => {
  assert.deepEqual(fieldsOf({ ...validBody(), latitude: 91 }), ["latitude"]);
  assert.deepEqual(fieldsOf({ ...validBody(), latitude: -90.5 }), ["latitude"]);
  assert.deepEqual(fieldsOf({ ...validBody(), latitude: 90 }), []);
  assert.deepEqual(fieldsOf({ ...validBody(), longitude: 180.1 }), ["longitude"]);
  assert.deepEqual(fieldsOf({ ...validBody(), longitude: -180 }), []);
  assert.deepEqual(fieldsOf({ ...validBody(), latitude: "abc" }), ["latitude"]);
  assert.deepEqual(fieldsOf({ ...validBody(), latitude: NaN }), ["latitude"]);
  assert.deepEqual(fieldsOf({ ...validBody(), longitude: "1e2" }), ["longitude"]);
});

test("gender_policy and status only accept the database values", () => {
  assert.deepEqual(fieldsOf({ ...validBody(), gender_policy: "Everyone" }), ["gender_policy"]);
  assert.deepEqual(fieldsOf({ ...validBody(), gender_policy: "mixed" }), ["gender_policy"]); // exact match, like the CHECK
  assert.deepEqual(fieldsOf({ ...validBody(), status: "Open" }), ["status"]);
  for (const g of ["Male Only", "Female Only", "Mixed"]) assert.deepEqual(fieldsOf({ ...validBody(), gender_policy: g }), []);
  for (const s of ["Pending", "Approved", "Rejected"]) assert.deepEqual(fieldsOf({ ...validBody(), status: s }), []);
});

test("curfew must be a real time", () => {
  for (const bad of ["25:00", "22:60", "9:00", "22", "abc", "22:00:61", 2200]) {
    assert.deepEqual(fieldsOf({ ...validBody(), curfew: bad }), ["curfew"], `curfew ${bad}`);
  }
  assert.deepEqual(fieldsOf({ ...validBody(), curfew: "00:00" }), []);
  assert.deepEqual(fieldsOf({ ...validBody(), curfew: "23:59" }), []);
});

test("owner_id and campus_id must be positive whole numbers", () => {
  for (const bad of [0, -1, 1.5, "abc", "1; DROP TABLE owners", [], {}, true]) {
    assert.deepEqual(fieldsOf({ ...validBody(), owner_id: bad }), ["owner_id"], `owner_id ${JSON.stringify(bad)}`);
  }
});

test("text fields must be strings (no objects or arrays)", () => {
  assert.deepEqual(fieldsOf({ ...validBody(), name: { $ne: "" } }), ["name"]);
  assert.deepEqual(fieldsOf({ ...validBody(), rules: ["a"] }), ["rules"]);
});

test("body must be a JSON object", () => {
  for (const bad of [undefined, null, "text", 5, []]) {
    const { errors, values } = validateProperty(bad);
    assert.equal(errors.length, 1);
    assert.equal(values, null);
  }
});

test("extra fields in the body are ignored (property_id cannot be injected)", () => {
  const { errors, values } = validateProperty({ ...validBody(), property_id: 99, is_admin: true });
  assert.deepEqual(errors, []);
  assert.ok(!("property_id" in values) && !("is_admin" in values));
});

test("each field produces at most one error message", () => {
  const fields = fieldsOf({});
  assert.equal(new Set(fields).size, fields.length);
});
