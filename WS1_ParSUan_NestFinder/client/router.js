export const listPath = "#/properties";
export const addPath = "#/properties/new";

export function detailPath(id) {
  return `#/properties/${encodeURIComponent(id)}`;
}

export function editPath(id) {
  return `#/properties/${encodeURIComponent(id)}/edit`;
}

export function routeFromHash(hash) {
  const rawPath = String(hash || "").replace(/^#/, "");
  const path = rawPath.replace(/\/+$/, "") || "/properties";

  if (path === "/properties") return { name: "list" };
  if (path === "/properties/new") return { name: "add" };

  const editMatch = path.match(/^\/properties\/([^/]+)\/edit$/);
  if (editMatch) {
    const id = decodeRouteId(editMatch[1]);
    return id === null ? { name: "notFound" } : { name: "edit", id };
  }

  const detailMatch = path.match(/^\/properties\/([^/]+)$/);
  if (detailMatch) {
    const id = decodeRouteId(detailMatch[1]);
    return id === null ? { name: "notFound" } : { name: "detail", id };
  }

  return { name: "notFound" };
}

function decodeRouteId(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}
