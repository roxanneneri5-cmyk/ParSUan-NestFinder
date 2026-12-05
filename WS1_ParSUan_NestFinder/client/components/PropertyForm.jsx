import { useEffect, useRef, useState } from "react";
import { GENDER_POLICIES, STATUSES, toPayload, validateForm } from "../validation.js";
import { ownerLabel } from "../format.js";
import { listPath } from "../router.js";

// One labelled form row: label, optional hint, the input (children), and its error message.
function Field({ name, label, required, hint, error, wide, children }) {
  return (
    <div className={`field${wide ? " field-wide" : ""}${error ? " field-invalid" : ""}`}>
      <label htmlFor={name}>
        {label}
        {required && (
          <span className="required" aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </label>
      {hint && (
        <p className="hint" id={`${name}-hint`}>
          {hint}
        </p>
      )}
      {children}
      {error && (
        <p className="field-error" id={`${name}-error`}>
          <span className="visually-hidden">Error: </span>
          {error}
        </p>
      )}
    </div>
  );
}

// PropertyForm: the one form used for BOTH Add and Edit (FR4, FR5, FR7).
//   initialValues      the starting text values (empty for Add, the current property for Edit)
//   onSubmit(payload)  called only when the browser-side checks pass
//   serverError        a message from the API after a failed save (shown at the top)
//   serverFieldErrors  { field: message } from an API 400, shown next to the fields
export default function PropertyForm({
  initialValues,
  owners,
  campuses,
  submitLabel,
  submitting,
  serverError,
  serverFieldErrors,
  onSubmit,
}) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [focusRequest, setFocusRequest] = useState(0);
  const formRef = useRef(null);

  // Show the API's field messages next to the inputs.
  useEffect(() => {
    if (serverFieldErrors && Object.keys(serverFieldErrors).length > 0) {
      setErrors(serverFieldErrors);
      setFocusRequest((n) => n + 1);
    }
  }, [serverFieldErrors]);

  // After a failed check, move the keyboard focus to the first invalid field.
  useEffect(() => {
    if (focusRequest === 0) return;
    const firstInvalid = formRef.current && formRef.current.querySelector('[aria-invalid="true"]');
    if (firstInvalid) firstInvalid.focus();
  }, [focusRequest]);

  function handleChange(event) {
    const next = { ...values, [event.target.name]: event.target.value };
    setValues(next);
    if (submitted) setErrors(validateForm(next)); // re-check while the user fixes things
  }

  function handleSubmit(event) {
    event.preventDefault();
    const found = validateForm(values);
    setSubmitted(true);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setFocusRequest((n) => n + 1);
      return;
    }
    onSubmit(toPayload(values));
  }

  // The props every input shares.
  function inputProps(name, hint) {
    const describedBy = [hint ? `${name}-hint` : "", errors[name] ? `${name}-error` : ""].filter(Boolean).join(" ");
    return {
      id: name,
      name,
      value: values[name],
      onChange: handleChange,
      "aria-invalid": errors[name] ? "true" : "false",
      "aria-describedby": describedBy || undefined,
    };
  }

  const bannerText = serverError || (Object.keys(errors).length > 0 ? "Please fix the highlighted fields" : "");

  return (
    <form ref={formRef} className="property-form" onSubmit={handleSubmit} noValidate>
      {bannerText && (
        <div className="status status-error" role="alert">
          <p className="status-text">{bannerText}</p>
        </div>
      )}

      <p className="form-note">
        Fields marked <span aria-hidden="true">*</span>
        <span className="visually-hidden">with an asterisk</span> are required.
      </p>

      <div className="form-grid">
        <Field name="owner_id" label="Owner" required error={errors.owner_id}>
          <select {...inputProps("owner_id")} required>
            <option value="">Select an owner</option>
            {owners.map((o) => (
              <option key={o.owner_id} value={o.owner_id}>
                {ownerLabel(o)}
              </option>
            ))}
          </select>
        </Field>

        <Field name="campus_id" label="Campus" required error={errors.campus_id}>
          <select {...inputProps("campus_id")} required>
            <option value="">Select a campus</option>
            {campuses.map((c) => (
              <option key={c.campus_id} value={c.campus_id}>
                {c.campus_name}
              </option>
            ))}
          </select>
        </Field>

        <Field name="name" label="Property name" required error={errors.name}>
          <input type="text" maxLength={150} {...inputProps("name")} required />
        </Field>

        <Field name="address" label="Address" required error={errors.address}>
          <input type="text" maxLength={255} {...inputProps("address")} required />
        </Field>

        <Field name="latitude" label="Latitude" required hint="A number from -90 to 90, for example 13.7015" error={errors.latitude}>
          <input type="number" step="any" inputMode="decimal" {...inputProps("latitude", true)} required />
        </Field>

        <Field name="longitude" label="Longitude" required hint="A number from -180 to 180, for example 123.4990" error={errors.longitude}>
          <input type="number" step="any" inputMode="decimal" {...inputProps("longitude", true)} required />
        </Field>

        <Field name="gender_policy" label="Gender policy" required error={errors.gender_policy}>
          <select {...inputProps("gender_policy")} required>
            {GENDER_POLICIES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </Field>

        <Field name="status" label="Status" required error={errors.status}>
          <select {...inputProps("status")} required>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </Field>

        <Field name="curfew" label="Curfew" hint="Optional. Leave empty if there is no curfew." error={errors.curfew}>
          <input type="time" {...inputProps("curfew", true)} />
        </Field>

        <Field name="landmark_directions" label="Landmark and directions" wide error={errors.landmark_directions}>
          <textarea rows={3} {...inputProps("landmark_directions")} />
        </Field>

        <Field name="rules" label="Rules" wide error={errors.rules}>
          <textarea rows={3} {...inputProps("rules")} />
        </Field>

        <Field name="description" label="Description" wide error={errors.description}>
          <textarea rows={4} {...inputProps("description")} />
        </Field>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? "Saving…" : submitLabel}
        </button>
        <a className="btn btn-secondary" href={listPath}>
          Cancel
        </a>
      </div>
    </form>
  );
}
