// Tests of the route logic with a FAKE database. They check status codes, JSON shapes, the SQL
// placeholders, and that errors never leak. They do NOT prove that the SQL is valid PostgreSQL;
// that only happens against the real Supabase database.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createPropertyHandlers } from "../propertyHandlers.js";
import { createLookupHandlers } from "../lookupHandlers.js";

// A fake pool: records every query and returns the answers we queue up.
function fakePool() {
  return {
    calls: [],
    answers: [],
    async query(sql, params) {
      this.calls.push({ sql, params });
      const next = this.answers.shift();
      if (next instanceof Error) throw next;
      return next ?? { rows: [], rowCount: 0 };
    },
  };
}

// A fake response that remembers what the handler did.
function fakeRes() {
  return {
    statusCode: 200, body: undefined, ended: false,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; return this; },
    end() { this.ended = true; return this; },
  };
}

const dbError = (code, extra = {}) => Object.assign(new Error("secret internal detail: password=hunter2 host=db.internal"), { code, ...extra });

const validBody = () => ({
  owner_id: 1, campus_id: 1, name: "Test House", address: "Sample Street 99",
  latitude: 13.7, longitude: 123.5, landmark_directions: "", rules: "", curfew: "22:00",
  gender_policy: "Mixed", description: "", status: "Pending",
});

let pool, h, lookups, logged;
const realConsoleError = console.error;
beforeEach(() => {
  pool = fakePool();
  h = createPropertyHandlers(pool);
  lookups = createLookupHandlers(pool);
  logged = [];
  console.error = (...args) => logged.push(args); // keep test output clean and let us check logging
});
test.after(() => { console.error = realConsoleError; });

const noLeak = (res) => {
  const text = JSON.stringify(res.body);
  assert.ok(!/hunter2|db\.internal|secret internal|password|stack/i.test(text), `response leaked: ${text}`);
};

// ---------- GET /api/properties ----------
test("list: 200 + array, newest first, 4 placeholders", async () => {
  pool.answers.push({ rows: [{ property_id: 15 }, { property_id: 14 }] });
  const res = fakeRes();
  await h.list({ query: {} }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.length, 2);
  const { sql, params } = pool.calls[0];
  assert.match(sql, /ORDER BY p\.property_id DESC/);
  for (const n of [1, 2, 3, 4]) assert.ok(sql.includes(`$${n}`), `$${n} missing`);
  assert.deepEqual(params, [null, null, null, null]);
});

test("list: search and filters are passed as values, not put in the SQL (SR1)", async () => {
  const evil = "x'; DROP TABLE properties; --";
  pool.answers.push({ rows: [] });
  await h.list({ query: { q: evil, status: "Approved", gender_policy: "Female Only", owner_id: "2" } }, fakeRes());
  const { sql, params } = pool.calls[0];
  assert.ok(!sql.includes("DROP TABLE") && !sql.includes("Approved") && !sql.includes("Female Only"));
  assert.equal(params[0], `%${evil}%`);
  assert.equal(params[1], "Approved");
  assert.equal(params[2], "Female Only");
  assert.equal(params[3], 2);
});

test("list: % and _ in the search are escaped as plain characters", async () => {
  pool.answers.push({ rows: [] });
  await h.list({ query: { q: "50%_off" } }, fakeRes());
  assert.equal(pool.calls[0].params[0], "%50\\%\\_off%");
});

test("list: blank or array query values mean 'no filter'", async () => {
  pool.answers.push({ rows: [] });
  await h.list({ query: { q: "   ", status: ["a", "b"], gender_policy: "", owner_id: "" } }, fakeRes());
  assert.deepEqual(pool.calls[0].params, [null, null, null, null]);
});

test("list: an invalid owner_id returns [] without querying (SR6)", async () => {
  for (const bad of ["abc", "0", "-3", "1.5", "1 OR 1=1"]) {
    const res = fakeRes();
    await h.list({ query: { owner_id: bad } }, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, []);
  }
  assert.equal(pool.calls.length, 0);
});

test("list: database failure -> 500, generic message, details only in the log (SR5)", async () => {
  pool.answers.push(dbError("XX000"));
  const res = fakeRes();
  await h.list({ query: {} }, res);
  assert.equal(res.statusCode, 500);
  assert.deepEqual(res.body, { error: "Could not load the properties" });
  noLeak(res);
  assert.equal(logged.length, 1);
});

test("list SQL reads only name from users: no email, password, or ID proof", async () => {
  pool.answers.push({ rows: [] });
  await h.list({ query: {} }, fakeRes());
  assert.ok(!/password_hash|email|contact_no|id_proof_path/i.test(pool.calls[0].sql));
});

// ---------- GET /api/properties/:id ----------
test("getOne: invalid ids -> 404 and the database is never touched (SR6)", async () => {
  for (const bad of ["abc", "0", "-1", "1.5", "1; DROP TABLE properties", "99999999999999999999", undefined]) {
    const res = fakeRes();
    await h.getOne({ params: { id: bad } }, res);
    assert.equal(res.statusCode, 404, `id ${bad}`);
    assert.deepEqual(res.body, { error: "Property not found" });
  }
  assert.equal(pool.calls.length, 0);
});

test("getOne: found -> 200 + object; the id is passed as a number value", async () => {
  pool.answers.push({ rows: [{ property_id: 3, name: "Mercado Apartments" }] });
  const res = fakeRes();
  await h.getOne({ params: { id: "3" } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.property_id, 3);
  assert.deepEqual(pool.calls[0].params, [3]);
  assert.ok(pool.calls[0].sql.includes("$1"));
});

test("getOne: missing row -> 404", async () => {
  pool.answers.push({ rows: [] });
  const res = fakeRes();
  await h.getOne({ params: { id: "999" } }, res);
  assert.equal(res.statusCode, 404);
});

test("getOne: database failure -> 500 generic", async () => {
  pool.answers.push(dbError("XX000"));
  const res = fakeRes();
  await h.getOne({ params: { id: "3" } }, res);
  assert.equal(res.statusCode, 500);
  noLeak(res);
});

// ---------- POST /api/properties ----------
test("create: invalid body -> 400 in the Section 4 shape, nothing is saved (SR3)", async () => {
  const res = fakeRes();
  await h.create({ body: { name: "" } }, res);
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.error, "Please fix the highlighted fields");
  assert.ok(Array.isArray(res.body.errors) && res.body.errors.length > 0);
  assert.ok(res.body.errors.every((m) => typeof m === "string"));
  assert.equal(res.body.fields.name, "Name is required");
  assert.equal(pool.calls.length, 0);
});

test("create: no body at all -> 400", async () => {
  const res = fakeRes();
  await h.create({ body: undefined }, res);
  assert.equal(res.statusCode, 400);
  assert.equal(pool.calls.length, 0);
});

test("create: valid -> 201 + the new record; INSERT uses 12 placeholders in column order", async () => {
  pool.answers.push({ rows: [{ property_id: 16 }] }, { rows: [{ property_id: 16, name: "Test House", owner_name: "Rosa Dela Cruz" }] });
  const res = fakeRes();
  await h.create({ body: validBody() }, res);
  assert.equal(res.statusCode, 201);
  assert.equal(res.body.property_id, 16);
  assert.equal(pool.calls.length, 2);
  const insert = pool.calls[0];
  assert.match(insert.sql, /INSERT INTO properties/);
  assert.match(insert.sql, /RETURNING property_id/);
  for (let n = 1; n <= 12; n++) assert.ok(insert.sql.includes(`$${n}`));
  assert.deepEqual(insert.params, [1, 1, "Test House", "Sample Street 99", 13.7, 123.5, null, null, "22:00", "Mixed", null, "Pending"]);
  assert.deepEqual(pool.calls[1].params, [16]);
});

test("create: SQL injection text is stored as a plain value, never put in the SQL (SR1)", async () => {
  const evil = "Bob'); DROP TABLE properties; --";
  pool.answers.push({ rows: [{ property_id: 16 }] }, { rows: [{ property_id: 16 }] });
  await h.create({ body: { ...validBody(), name: evil } }, fakeRes());
  for (const c of pool.calls) assert.ok(!c.sql.includes("DROP TABLE"));
  assert.ok(pool.calls[0].params.includes(evil));
});

test("create: a property_id sent in the body is ignored", async () => {
  pool.answers.push({ rows: [{ property_id: 16 }] }, { rows: [{ property_id: 16 }] });
  await h.create({ body: { ...validBody(), property_id: 1 } }, fakeRes());
  assert.equal(pool.calls[0].params.length, 12); // exactly the 12 editable columns; no property_id value
  assert.ok(!/property_id\s*=/.test(pool.calls[0].sql.split("VALUES")[0])); // the INSERT never sets property_id
});

test("create: unknown owner/campus (foreign key) -> 400, no leak", async () => {
  pool.answers.push(dbError("23503", { constraint: "fk_properties_owner" }));
  const res = fakeRes();
  await h.create({ body: validBody() }, res);
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.error, "Please fix the highlighted fields");
  noLeak(res);
});

test("create: other database failure -> 500 generic", async () => {
  pool.answers.push(dbError("XX000"));
  const res = fakeRes();
  await h.create({ body: validBody() }, res);
  assert.equal(res.statusCode, 500);
  assert.deepEqual(res.body, { error: "Could not save the property" });
  noLeak(res);
});

// ---------- PUT /api/properties/:id ----------
test("update: invalid id -> 404 without touching the database", async () => {
  const res = fakeRes();
  await h.update({ params: { id: "abc" }, body: validBody() }, res);
  assert.equal(res.statusCode, 404);
  assert.equal(pool.calls.length, 0);
});

test("update: invalid body -> 400, nothing saved", async () => {
  const res = fakeRes();
  await h.update({ params: { id: "3" }, body: { ...validBody(), status: "Open" } }, res);
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.fields.status.includes("Pending"), true);
  assert.equal(pool.calls.length, 0);
});

test("update: valid -> 200 + updated record; id is the 13th placeholder", async () => {
  pool.answers.push({ rows: [{ property_id: 3 }], rowCount: 1 }, { rows: [{ property_id: 3, name: "Test House" }] });
  const res = fakeRes();
  await h.update({ params: { id: "3" }, body: validBody() }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.property_id, 3);
  const upd = pool.calls[0];
  assert.match(upd.sql, /UPDATE properties/);
  assert.match(upd.sql, /WHERE property_id = \$13/);
  assert.equal(upd.params.length, 13);
  assert.equal(upd.params[12], 3);
});

test("update: row does not exist -> 404", async () => {
  pool.answers.push({ rows: [], rowCount: 0 });
  const res = fakeRes();
  await h.update({ params: { id: "999" }, body: validBody() }, res);
  assert.equal(res.statusCode, 404);
  assert.equal(pool.calls.length, 1);
});

test("update: unknown owner (foreign key) -> 400; other failure -> 500 generic", async () => {
  pool.answers.push(dbError("23503", { constraint: "fk_properties_owner" }));
  let res = fakeRes();
  await h.update({ params: { id: "3" }, body: validBody() }, res);
  assert.equal(res.statusCode, 400);
  noLeak(res);

  pool.answers.push(dbError("XX000"));
  res = fakeRes();
  await h.update({ params: { id: "3" }, body: validBody() }, res);
  assert.equal(res.statusCode, 500);
  assert.deepEqual(res.body, { error: "Could not update the property" });
  noLeak(res);
});

// ---------- DELETE /api/properties/:id ----------
test("remove: invalid id -> 404 without touching the database", async () => {
  for (const bad of ["abc", "0", "-1", "1.5"]) {
    const res = fakeRes();
    await h.remove({ params: { id: bad } }, res);
    assert.equal(res.statusCode, 404);
  }
  assert.equal(pool.calls.length, 0);
});

test("remove: success -> 204 with no body", async () => {
  pool.answers.push({ rowCount: 1 });
  const res = fakeRes();
  await h.remove({ params: { id: "6" } }, res);
  assert.equal(res.statusCode, 204);
  assert.equal(res.body, undefined);
  assert.equal(res.ended, true);
  assert.match(pool.calls[0].sql, /DELETE FROM properties WHERE property_id = \$1/);
  assert.deepEqual(pool.calls[0].params, [6]);
});

test("remove: missing row -> 404", async () => {
  pool.answers.push({ rowCount: 0 });
  const res = fakeRes();
  await h.remove({ params: { id: "999" } }, res);
  assert.equal(res.statusCode, 404);
});

test("remove: blocked by a foreign key -> 500 with a clear friendly message, details only in the log", async () => {
  pool.answers.push(dbError("23503", { constraint: "fk_inquiries_room" }));
  const res = fakeRes();
  await h.remove({ params: { id: "1" } }, res);
  assert.equal(res.statusCode, 500);
  assert.equal(res.body.error, "This property cannot be deleted because it still has related inquiries or stays.");
  noLeak(res);
  assert.ok(!JSON.stringify(res.body).includes("fk_inquiries_room"));
  assert.equal(logged.length, 1); // the constraint name is logged on the server
  assert.equal(pool.calls.length, 1); // exactly one statement: no force-delete of related rows
});

test("remove: other database failure -> 500 generic", async () => {
  pool.answers.push(dbError("XX000"));
  const res = fakeRes();
  await h.remove({ params: { id: "6" } }, res);
  assert.equal(res.statusCode, 500);
  assert.deepEqual(res.body, { error: "Could not delete the property" });
  noLeak(res);
});

// ---------- GET /api/owners, /api/campuses ----------
test("owners: 200 + rows; selects only id, name, verification status", async () => {
  pool.answers.push({ rows: [{ owner_id: 1, name: "Rosa Dela Cruz", verification_status: "Verified" }] });
  const res = fakeRes();
  await lookups.listOwners({}, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body[0].name, "Rosa Dela Cruz");
  assert.ok(!/password_hash|email|contact_no|id_proof_path/i.test(pool.calls[0].sql));
});

test("campuses: 200 + rows", async () => {
  pool.answers.push({ rows: [{ campus_id: 1, campus_name: "Partido State University - Goa Campus" }] });
  const res = fakeRes();
  await lookups.listCampuses({}, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.length, 1);
});

test("lookups: failure -> 500 generic", async () => {
  pool.answers.push(dbError("XX000"), dbError("XX000"));
  let res = fakeRes();
  await lookups.listOwners({}, res);
  assert.equal(res.statusCode, 500); noLeak(res);
  res = fakeRes();
  await lookups.listCampuses({}, res);
  assert.equal(res.statusCode, 500); noLeak(res);
});

test("the handlers only ever run SELECT/INSERT/UPDATE/DELETE on the intended tables", async () => {
  pool.answers.push({ rows: [] }, { rows: [{ property_id: 1 }] }, { rows: [{}] }, { rowCount: 1, rows: [{}] }, { rows: [{}] }, { rowCount: 1 }, { rows: [] }, { rows: [] });
  await h.list({ query: {} }, fakeRes());
  await h.create({ body: validBody() }, fakeRes());
  await h.update({ params: { id: "1" }, body: validBody() }, fakeRes());
  await h.remove({ params: { id: "1" } }, fakeRes());
  await lookups.listOwners({}, fakeRes());
  await lookups.listCampuses({}, fakeRes());
  for (const { sql } of pool.calls) {
    const writes = sql.match(/\b(INSERT INTO|UPDATE|DELETE FROM)\s+(\w+)/gi) || [];
    for (const w of writes) assert.match(w, /properties$/i, `unexpected write: ${w}`);
  }
});
