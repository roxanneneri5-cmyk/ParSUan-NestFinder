import { GENDER_POLICIES, STATUSES } from "../validation.js";

export default function SearchFilters({ filters, onChange, owners, ownersError, hasFilters, onClear }) {
  function update(event) {
    onChange((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  return (
    <div className="filters" role="search" aria-label="Search and filter properties">
      <div className="field">
        <label htmlFor="property-search">Search properties</label>
        <input
          id="property-search"
          name="q"
          type="search"
          value={filters.q}
          onChange={update}
          placeholder="Name, address, or landmark"
        />
      </div>

      <div className="field">
        <label htmlFor="status-filter">Status</label>
        <select id="status-filter" name="status" value={filters.status} onChange={update}>
          <option value="">All statuses</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="gender-filter">Gender policy</label>
        <select id="gender-filter" name="gender_policy" value={filters.gender_policy} onChange={update}>
          <option value="">All policies</option>
          {GENDER_POLICIES.map((policy) => (
            <option key={policy} value={policy}>
              {policy}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="owner-filter">Owner</label>
        <select id="owner-filter" name="owner_id" value={filters.owner_id} onChange={update}>
          <option value="">All owners</option>
          {owners.map((owner) => (
            <option key={owner.owner_id} value={owner.owner_id}>
              {owner.name}
            </option>
          ))}
        </select>
        {ownersError && <p className="hint" role="status">{ownersError}</p>}
      </div>

      {hasFilters && (
        <button type="button" className="btn btn-secondary filters-clear" onClick={onClear}>
          Clear filters
        </button>
      )}
    </div>
  );
}
