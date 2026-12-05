// routes.js: every API route in one place. URL + method -> handler.
// index.js mounts this file under /api, so "/properties" here is /api/properties.
import { Router } from "express";
import { pool } from "./db.js";
import { createPropertyHandlers } from "./propertyHandlers.js";
import { createLookupHandlers } from "./lookupHandlers.js";

const properties = createPropertyHandlers(pool);
const lookups = createLookupHandlers(pool);

const router = Router();

// Major table: full CRUD
router.get("/properties", properties.list);
router.get("/properties/:id", properties.getOne);
router.post("/properties", properties.create);
router.put("/properties/:id", properties.update);
router.delete("/properties/:id", properties.remove);

// Supporting tables: read only (dropdown options)
router.get("/owners", lookups.listOwners);
router.get("/campuses", lookups.listCampuses);

export default router;
