import test from "node:test";
import assert from "node:assert/strict";
import { EMPTY_FORM, toPayload, validateForm } from "../validation.js";

test("browser property validation accepts the form defaults once required values are supplied", () => {
  const values = {
    ...EMPTY_FORM,
    owner_id: "1",
    campus_id: "1",
    name: "Sunrise Boarding House",
    address: "Goa, Camarines Sur",
    latitude: "13.7015",
    longitude: "123.4990",
  };

  assert.deepEqual(validateForm(values), {});
});

test("browser property validation rejects invalid required fields and coordinates", () => {
  const errors = validateForm({
    ...EMPTY_FORM,
    owner_id: "0",
    campus_id: "abc",
    latitude: "91",
    longitude: "",
  });

  assert.equal(errors.owner_id, "Please select a valid owner");
  assert.equal(errors.campus_id, "Please select a valid campus");
  assert.match(errors.latitude, /between -90 and 90/);
  assert.equal(errors.longitude, "Longitude is required");
});

test("toPayload converts numeric values and blank optional fields to null", () => {
  const payload = toPayload({
    ...EMPTY_FORM,
    owner_id: "1",
    campus_id: "2",
    name: "  Property  ",
    address: "  Goa  ",
    latitude: "13.5",
    longitude: "123.5",
  });

  assert.equal(payload.owner_id, 1);
  assert.equal(payload.campus_id, 2);
  assert.equal(payload.name, "Property");
  assert.equal(payload.latitude, 13.5);
  assert.equal(payload.landmark_directions, null);
  assert.equal(payload.curfew, null);
});
