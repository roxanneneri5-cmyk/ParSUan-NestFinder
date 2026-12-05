import { detailPath, editPath } from "../router.js";
import { formatCurfew } from "../format.js";

function statusClass(status) {
  return String(status || "").toLowerCase();
}

export default function PropertyTable({ properties, onDelete }) {
  return (
    <table className="property-table">
      <thead>
        <tr>
          <th scope="col">ID</th>
          <th scope="col">Property</th>
          <th scope="col">Gender policy</th>
          <th scope="col">Curfew</th>
          <th scope="col">Status</th>
          <th scope="col">Actions</th>
        </tr>
      </thead>
      <tbody>
        {properties.map((property) => (
          <tr key={property.property_id}>
            <td data-label="ID">{property.property_id}</td>
            <td data-label="Property">
              <a className="property-name" href={detailPath(property.property_id)}>
                {property.name}
              </a>
              <span className="property-address">{property.address}</span>
            </td>
            <td data-label="Gender policy">{property.gender_policy}</td>
            <td data-label="Curfew">{formatCurfew(property.curfew)}</td>
            <td data-label="Status">
              <span className={`badge badge-${statusClass(property.status)}`}>{property.status}</span>
            </td>
            <td data-label="Actions">
              <div className="row-actions">
                <a className="btn btn-secondary btn-small" href={editPath(property.property_id)}>
                  Edit
                </a>
                <button
                  type="button"
                  className="btn btn-danger btn-small"
                  onClick={() => onDelete(property)}
                  aria-label={`Delete ${property.name}`}
                >
                  Delete
                </button>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
