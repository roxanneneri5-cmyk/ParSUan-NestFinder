import { useEffect, useState } from "react";
import * as api from "../api.js";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import { formatCurfew } from "../format.js";
import { editPath, listPath } from "../router.js";

export default function PropertyDetailPage({ id, onDeleted }) {
  const [property, setProperty] = useState(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    document.title = "Property details – ParSUan NestFinder";
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setProperty(null);
    setError("");

    api
      .getProperty(id, controller.signal)
      .then(setProperty)
      .catch((err) => {
        if (err.name === "AbortError") return;
        setError(err.message);
      });

    return () => controller.abort();
  }, [id, reloadKey]);

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError("");
    try {
      await api.deleteProperty(id);
    } catch (err) {
      if (err.status !== 404) {
        setDeleteError(err.message);
        setDeleting(false);
        return;
      }
    }

    onDeleted(`"${property.name}" was deleted.`);
    window.location.hash = listPath;
  }

  function cancelDelete() {
    setConfirmingDelete(false);
    setDeleteError("");
  }

  if (error) {
    return (
      <section>
        <a className="back-link" href={listPath}>← Back to properties</a>
        <StatusMessage kind="error" message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      </section>
    );
  }

  if (!property) return <StatusMessage kind="loading" message="Loading property…" />;

  return (
    <section>
      <a className="back-link" href={listPath}>← Back to properties</a>
      <div className="page-header">
        <div>
          <h1>{property.name}</h1>
          <p>{property.address}</p>
        </div>
        <div className="detail-actions">
          <a className="btn btn-secondary" href={editPath(property.property_id)}>Edit property</a>
          <button type="button" className="btn btn-danger" onClick={() => setConfirmingDelete(true)}>
            Delete property
          </button>
        </div>
      </div>

      <dl className="details">
        <dt>Property ID</dt><dd>{property.property_id}</dd>
        <dt>Owner</dt><dd>{property.owner_name}</dd>
        <dt>Campus</dt><dd>{property.campus_name}</dd>
        <dt>Status</dt>
        <dd><span className={`badge badge-${String(property.status).toLowerCase()}`}>{property.status}</span></dd>
        <dt>Gender policy</dt><dd>{property.gender_policy}</dd>
        <dt>Curfew</dt><dd>{formatCurfew(property.curfew)}</dd>
        <dt>Coordinates</dt><dd>{property.latitude}, {property.longitude}</dd>
        <dt>Landmark and directions</dt><dd>{property.landmark_directions || "Not provided"}</dd>
        <dt>Rules</dt><dd>{property.rules || "Not provided"}</dd>
        <dt>Description</dt><dd>{property.description || "Not provided"}</dd>
      </dl>

      {confirmingDelete && (
        <ConfirmDialog
          title="Delete this property?"
          confirmLabel="Delete property"
          busy={deleting}
          error={deleteError}
          onConfirm={confirmDelete}
          onCancel={cancelDelete}
        >
          <p>
            You are about to delete <strong>{property.name}</strong>. This cannot be undone. Related records may prevent
            deletion; if so, the API will explain the problem.
          </p>
        </ConfirmDialog>
      )}
    </section>
  );
}
