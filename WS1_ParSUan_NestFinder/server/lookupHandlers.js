// lookupHandlers.js: read-only lists for the dropdowns (owners and campuses).
// Only GET exists for these tables. There is no create, update, or delete for them.

// The owner's name lives in the users table. Only the name is read from it.
// Never selected: email, password_hash, contact_no, id_proof_path.
const LIST_OWNERS = `
  SELECT o.owner_id, u.name, o.verification_status
  FROM owners o
  JOIN users u ON u.user_id = o.user_id
  ORDER BY u.name`;

const LIST_CAMPUSES = `
  SELECT campus_id, campus_name
  FROM campuses
  ORDER BY campus_name`;

export function createLookupHandlers(pool) {
  // GET /api/owners
  async function listOwners(req, res) {
    try {
      const { rows } = await pool.query(LIST_OWNERS);
      return res.json(rows);
    } catch (err) {
      console.error("GET /api/owners failed:", err);
      return res.status(500).json({ error: "Could not load the owners" });
    }
  }

  // GET /api/campuses
  async function listCampuses(req, res) {
    try {
      const { rows } = await pool.query(LIST_CAMPUSES);
      return res.json(rows);
    } catch (err) {
      console.error("GET /api/campuses failed:", err);
      return res.status(500).json({ error: "Could not load the campuses" });
    }
  }

  return { listOwners, listCampuses };
}
