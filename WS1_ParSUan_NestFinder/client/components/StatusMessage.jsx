export default function StatusMessage({ kind, message, onRetry, onDismiss }) {
  const role = kind === "error" ? "alert" : "status";

  return (
    <div className={`status status-${kind}`} role={role} aria-live={kind === "error" ? "assertive" : "polite"}>
      <p className="status-text">{message}</p>
      {onRetry && (
        <button type="button" className="btn btn-link" onClick={onRetry}>
          Try again
        </button>
      )}
      {onDismiss && (
        <button type="button" className="btn btn-link" onClick={onDismiss} aria-label="Dismiss message">
          Dismiss
        </button>
      )}
    </div>
  );
}
