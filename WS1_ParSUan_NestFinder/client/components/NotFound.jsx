import { listPath } from "../router.js";

export default function NotFound() {
  return (
    <section>
      <h1>Page not found</h1>
      <p className="status status-empty">The page you requested does not exist.</p>
      <a className="btn btn-primary" href={listPath}>
        Back to properties
      </a>
    </section>
  );
}
