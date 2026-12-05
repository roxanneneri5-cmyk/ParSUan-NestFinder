import { useEffect, useState } from "react";
import * as api from "../api.js";
import PropertyForm from "../components/PropertyForm.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import useLookups from "../hooks/useLookups.js";
import { EMPTY_FORM, propertyToForm } from "../validation.js";
import { listPath } from "../router.js";

export default function PropertyFormPage({ id, onSaved }) {
  const lookups = useLookups();
  const [initialValues, setInitialValues] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [serverFieldErrors, setServerFieldErrors] = useState({});

  useEffect(() => {
    document.title = id ? "Edit property – ParSUan NestFinder" : "Add property – ParSUan NestFinder";
  }, [id]);

  useEffect(() => {
    if (!id) {
      setInitialValues(EMPTY_FORM);
      setLoadError("");
      return undefined;
    }

    const controller = new AbortController();
    setInitialValues(null);
    setLoadError("");

    api
      .getProperty(id, controller.signal)
      .then((property) => setInitialValues(propertyToForm(property)))
      .catch((err) => {
        if (err.name === "AbortError") return;
        setLoadError(err.message);
      });

    return () => controller.abort();
  }, [id, reloadKey]);

  async function saveProperty(payload) {
    setSubmitting(true);
    setServerError("");
    setServerFieldErrors({});

    try {
      if (id) {
        await api.updateProperty(id, payload);
        onSaved("Property changes were saved.");
      } else {
        await api.createProperty(payload);
        onSaved("Property was added.");
      }
      window.location.hash = listPath;
    } catch (err) {
      setServerError(err.message);
      setServerFieldErrors(err.fields || {});
    } finally {
      setSubmitting(false);
    }
  }

  function retryLoads() {
    setLoadError("");
    setReloadKey((key) => key + 1);
    lookups.reload();
  }

  if (loadError) {
    return (
      <section>
        <a className="back-link" href={listPath}>← Back to properties</a>
        <StatusMessage kind="error" message={loadError} onRetry={retryLoads} />
      </section>
    );
  }

  if (lookups.error) {
    return (
      <section>
        <a className="back-link" href={listPath}>← Back to properties</a>
        <StatusMessage kind="error" message={lookups.error} onRetry={retryLoads} />
      </section>
    );
  }

  if (lookups.loading || !initialValues) {
    return <StatusMessage kind="loading" message="Loading property form…" />;
  }

  return (
    <section>
      <a className="back-link" href={listPath}>← Back to properties</a>
      <div className="page-header">
        <div>
          <h1>{id ? "Edit property" : "Add property"}</h1>
          <p>{id ? "Update the property information below." : "Enter the new property information below."}</p>
        </div>
      </div>
      <PropertyForm
        initialValues={initialValues}
        owners={lookups.owners}
        campuses={lookups.campuses}
        submitLabel={id ? "Save changes" : "Add property"}
        submitting={submitting}
        serverError={serverError}
        serverFieldErrors={serverFieldErrors}
        onSubmit={saveProperty}
      />
    </section>
  );
}
