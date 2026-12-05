import test from "node:test";
import assert from "node:assert/strict";
import { addPath, detailPath, editPath, listPath, routeFromHash } from "../router.js";

test("route links use the supported property routes", () => {
  assert.equal(listPath, "#/properties");
  assert.equal(addPath, "#/properties/new");
  assert.equal(detailPath(12), "#/properties/12");
  assert.equal(editPath(12), "#/properties/12/edit");
});

test("routeFromHash recognizes list, add, detail, and edit routes", () => {
  assert.deepEqual(routeFromHash(""), { name: "list" });
  assert.deepEqual(routeFromHash("#/properties/new"), { name: "add" });
  assert.deepEqual(routeFromHash("#/properties/12"), { name: "detail", id: "12" });
  assert.deepEqual(routeFromHash("#/properties/12/edit"), { name: "edit", id: "12" });
});

test("routeFromHash safely rejects unknown or malformed routes", () => {
  assert.deepEqual(routeFromHash("#/unknown"), { name: "notFound" });
  assert.deepEqual(routeFromHash("#/properties/%E0%A4%A"), { name: "notFound" });
});
