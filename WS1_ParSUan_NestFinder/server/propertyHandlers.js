// propertyHandlers.js: what each /api/properties route does.
// Every handler follows the same path: check the input -> run ONE parameterized query -> send JSON.
// The database pool is passed in (createPropertyHandlers(pool)), so this file has no Express import.

import { parseId, validateProperty } from "./validation.js";

// SR1: every SQL statement below is a fixed text with $1, $2... placeholders.
// User input only travels in the values array, never inside the SQL text.

// Shared by the list and the detail routes: a property with the owner's NAME and the campus NAME.
// Only owners -> users.name is read from users. No email, password hash, or ID proof is selected.
// NUMERIC columns come back from PostgreSQL as text, so latitude/longitude are cast to numbers,
// and the curfew is formatted as HH:MM so an <input type="time"> can show it.
const SELECT_PROPERTY = `
  SELECT p.property_id, p.owner_id, u.name AS owner_name,
         o.verification_status AS owner_verification_status,
         p.campus_id, c.campus_name,
         p.name, p.address,
         p.latitude::float8 AS latitude, p.longitude::float8 AS longitude,
         p.landmark_directions, p.rules,
         to_char(p.curfew, 'HH24:MI') AS curfew,
         p.gender_policy, p.description, p.status
  FROM properties p
  JOIN owners o ON o.owner_id = p.owner_id
  JOIN users u ON u.user_id = o.user_id
  JOIN campuses c ON c.campus_id = p.campus_id`;

// Search (name, address, landmark) + three optional filters, all in ONE fixed query.
// "$1::text IS NULL OR ..." means: when that filter is empty (NULL), it is skipped.
// Newest first = highest property_id first (the table has no created_at column).
const LIST_PROPERTIES = SELECT_PROPERTY + `
  WHERE ($1::text IS NULL OR p.name ILIKE $1 OR p.address ILIKE $1 OR p.landmark_directions ILIKE $1)
    AND ($2::text IS NULL OR p.status = $2)
    AND ($3::text IS NULL OR p.gender_policy = $3)
    AND ($4::int  IS NULL OR p.owner_id = $4)
  ORDER BY p.property_id DESC`;

const GET_PROPERTY = SELECT_PROPERTY + ` WHERE p.property_id = $1`;

const INSERT_PROPERTY = `
  INSERT INTO properties
    (owner_id, campus_id, name, address, latitude, longitude,
     landmark_directions, rules, curfew, gender_policy, description, status)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
  RETURNING property_id`;

const UPDATE_PROPERTY = `
  UPDATE properties
  SET owner_id = $1, campus_id = $2, name = $3, address = $4, latitude = $5, longitude = $6,
      landmark_directions = $7, rules = $8, curfew = $9, gender_policy = $10,
      description = $11, status = $12
  WHERE property_id = $13
  RETURNING property_id`;

const DELETE_PROPERTY = `DELETE FROM properties WHERE property_id = $1`;

const FOREIGN_KEY_VIOLATION = "23503"; // PostgreSQL error code

// The values for $1..$12 of the INSERT and UPDATE, in the same order as the columns above.
function toParams(v) {
  return [
    v.owner_id, v.campus_id, v.name, v.address, v.latitude, v.longitude,
    v.landmark_directions, v.rules, v.curfew, v.gender_policy, v.description, v.status,
  ];
}

// 400 in the format required by Section 4: { error, errors[] }.
// "fields" is an extra key ({ name: "Name is required" }) so the React form can show each message
// next to its own input (FR7). Clients that only read error/errors are not affected.
function sendValidationError(res, errors) {
  return res.status(400).json({
    error: "Please fix the highlighted fields",
    errors: errors.map((e) => e.message),
    fields: Object.fromEntries(errors.map((e) => [e.field, e.message])),
  });
}

// SR5: the user gets a short, generic message. The technical details go to the server log only.
function sendServerError(res, where, err, message) {
  console.error(`${where} failed:`, err);
  return res.status(500).json({ error: message });
}

// Reads a query-string value like ?status=Approved. Anything that is not a non-empty text is "no filter".
function textFilter(value) {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

// In ILIKE, % and _ are wildcards. Escape them so the search box treats them as plain characters.
function toSearchPattern(q) {
  const text = textFilter(q);
  if (text === null) return null;
  return `%${text.slice(0, 100).replace(/[\\%_]/g, "\\$&")}%`;
}

export function createPropertyHandlers(pool) {
  // GET /api/properties?q=&status=&gender_policy=&owner_id=
  async function list(req, res) {
    const query = req.query || {};

    // owner_id must be a positive whole number. If it is not, no property can match it,
    // so answer with an empty list without touching the database (Section 4 has no 400 for GET).
    let ownerId = null;
    if (textFilter(query.owner_id) !== null) {
      ownerId = parseId(textFilter(query.owner_id));
      if (ownerId === null) return res.json([]);
    }

    try {
      const { rows } = await pool.query(LIST_PROPERTIES, [
        toSearchPattern(query.q),
        textFilter(query.status),
        textFilter(query.gender_policy),
        ownerId,
      ]);
      return res.json(rows);
    } catch (err) {
      return sendServerError(res, "GET /api/properties", err, "Could not load the properties");
    }
  }

  // GET /api/properties/:id
  async function getOne(req, res) {
    const id = parseId(req.params.id); // SR6
    if (id === null) return res.status(404).json({ error: "Property not found" });

    try {
      const { rows } = await pool.query(GET_PROPERTY, [id]);
      if (rows.length === 0) return res.status(404).json({ error: "Property not found" });
      return res.json(rows[0]);
    } catch (err) {
      return sendServerError(res, "GET /api/properties/:id", err, "Could not load the property");
    }
  }

  // POST /api/properties
  async function create(req, res) {
    const { errors, values } = validateProperty(req.body); // SR3
    if (errors.length > 0) return sendValidationError(res, errors);

    try {
      const inserted = await pool.query(INSERT_PROPERTY, toParams(values));
      // Read the new row back with the same query as GET, so the response has the owner and campus names.
      const { rows } = await pool.query(GET_PROPERTY, [inserted.rows[0].property_id]);
      return res.status(201).json(rows[0]);
    } catch (err) {
      if (err.code === FOREIGN_KEY_VIOLATION) {
        console.error("POST /api/properties rejected (unknown owner or campus):", err.constraint);
        return res.status(400).json({
          error: "Please fix the highlighted fields",
          errors: ["The selected owner or campus does not exist"],
        });
      }
      return sendServerError(res, "POST /api/properties", err, "Could not save the property");
    }
  }

  // PUT /api/properties/:id  (replaces all editable columns, like the Edit form sends them)
  async function update(req, res) {
    const id = parseId(req.params.id); // SR6
    if (id === null) return res.status(404).json({ error: "Property not found" });

    const { errors, values } = validateProperty(req.body); // SR3
    if (errors.length > 0) return sendValidationError(res, errors);

    try {
      const result = await pool.query(UPDATE_PROPERTY, [...toParams(values), id]);
      if (result.rowCount === 0) return res.status(404).json({ error: "Property not found" });
      const { rows } = await pool.query(GET_PROPERTY, [id]);
      return res.json(rows[0]);
    } catch (err) {
      if (err.code === FOREIGN_KEY_VIOLATION) {
        console.error("PUT /api/properties/:id rejected (unknown owner or campus):", err.constraint);
        return res.status(400).json({
          error: "Please fix the highlighted fields",
          errors: ["The selected owner or campus does not exist"],
        });
      }
      return sendServerError(res, "PUT /api/properties/:id", err, "Could not update the property");
    }
  }

  // DELETE /api/properties/:id
  async function remove(req, res) {
    const id = parseId(req.params.id); // SR6
    if (id === null) return res.status(404).json({ error: "Property not found" });

    try {
      const result = await pool.query(DELETE_PROPERTY, [id]);
      if (result.rowCount === 0) return res.status(404).json({ error: "Property not found" });
      return res.status(204).end(); // success: no body
    } catch (err) {
      // The database refuses to delete a property whose rooms still have inquiries or stays
      // (ON DELETE RESTRICT). We never force-delete those records. Section 4 lists only 404 and 500
      // for DELETE, so this is a 500 with a clear message; the technical details stay in the log.
      if (err.code === FOREIGN_KEY_VIOLATION) {
        console.error("DELETE /api/properties/:id blocked by a foreign key:", err.constraint);
        return res.status(500).json({
          error: "This property cannot be deleted because it still has related inquiries or stays.",
        });
      }
      return sendServerError(res, "DELETE /api/properties/:id", err, "Could not delete the property");
    }
  }

  return { list, getOne, create, update, remove };
}
