import { useEffect, useState } from "react";
import * as api from "../api.js";
import useLookups from "../hooks/useLookups.js";
import useDebouncedValue from "../hooks/useDebouncedValue.js";
import SearchFilters from "../components/SearchFilters.jsx";
import PropertyTable from "../components/PropertyTable.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { addPath } from "../router.js";

const NO_FILTERS = { q: "", status: "", gender_policy: "", owner_id: "" };

// PropertiesPage: the list page. FR1 (list), FR2 (search and filter), FR6 (delete), FR8 (states).
//   flash          a success message from another page (for example "…was added.")
//   onDismissFlash clears that message
export default function PropertiesPage({ flash, onDismissFlash }) {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [properties, setProperties] = useState(null); // null = nothing loaded yet
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [message, setMessage] = useState(""); // success message after deleting from this page
  const [toDelete, setToDelete] = useState(null); // the property waiting for confirmation
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const lookups = useLookups();

  // Typing in the search box waits 300 ms; the dropdown filters apply at once.
  const debouncedQ = useDebouncedValue(filters.q, 300);
  const { status, gender_policy, owner_id } = filters;

  useEffect(() => {
    document.title = "Properties – ParSUan NestFinder";
  }, []);

  // Ask the API for the matching rows whenever the search or a filter changes.
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    api
      .getProperties({ q: debouncedQ, status, gender_policy, owner_id }, controller.signal)
      .then((rows) => setProperties(rows))
      .catch((err) => {
        if (err.name === "AbortError") return; // an older request was replaced by a newer one
        setError(err.message);
      });
    return () => controller.abort();
  }, [debouncedQ, status, gender_policy, owner_id, reloadKey]);

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError("");
    try {
      await api.deleteProperty(toDelete.property_id);
    } catch (err) {
      // 404 means it is already gone, which is what the user wanted. Any other error stays on screen.
      if (err.status !== 404) {
        setDeleteError(err.message);
        setDeleting(false);
        return;
      }
    }
    setProperties((list) => list.filter((p) => p.property_id !== toDelete.property_id));
    setMessage(`"${toDelete.name}" was deleted.`);
    setToDelete(null);
    setDeleting(false);
  }

  function cancelDelete() {
    setToDelete(null);
    setDeleteError("");
  }

  const hasFilters = Object.values(filters).some((value) => value.trim() !== "");
  const banner = message || flash;

  function dismissBanner() {
    setMessage("");
    onDismissFlash();
  }

  let content;
  if (error) {
    content = <StatusMessage kind="error" message={error} onRetry={() => setReloadKey((n) => n + 1)} />;
  } else if (properties === null) {
    content = <StatusMessage kind="loading" message="Loading properties…" />;
  } else if (properties.length === 0) {
    content = hasFilters ? (
      <StatusMessage kind="empty" message="No properties match your search or filters." />
    ) : (
      <StatusMessage kind="empty" message="There are no properties yet." />
    );
  } else {
    content = (
      <>
        <p className="result-count" aria-live="polite">
          {properties.length} {properties.length === 1 ? "property" : "properties"} found
        </p>
        <PropertyTable properties={properties} onDelete={setToDelete} />
      </>
    );
  }

  return (
    <section>
      <div className="page-header">
        <h1>Properties</h1>
        <a className="btn btn-primary" href={addPath}>
          Add property
        </a>
      </div>

      {banner && <StatusMessage kind="success" message={banner} onDismiss={dismissBanner} />}

      <SearchFilters
        filters={filters}
        onChange={setFilters}
        owners={lookups.owners}
        ownersError={lookups.error}
        hasFilters={hasFilters}
        onClear={() => setFilters(NO_FILTERS)}
      />

      {content}

      {toDelete && (
        <ConfirmDialog
          title="Delete this property?"
          confirmLabel="Delete property"
          busy={deleting}
          error={deleteError}
          onConfirm={confirmDelete}
          onCancel={cancelDelete}
        >
          <p>
            You are about to delete <strong>{toDelete.name}</strong>. This cannot be undone. Related records may prevent
            deletion; if so, the API will explain the problem.
          </p>
        </ConfirmDialog>
      )}
    </section>
  );
}
