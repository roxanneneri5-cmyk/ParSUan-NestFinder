export function ownerLabel(owner) {
  const name = typeof owner.name === "string" ? owner.name.trim() : "";
  return name || `Owner ${owner.owner_id}`;
}

export function formatCurfew(value) {
  if (!value) return "No curfew";

  const match = String(value).match(/^([01]\d|2[0-3]):([0-5]\d)/);
  if (!match) return String(value);

  const hour = Number(match[1]);
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${match[2]} ${hour < 12 ? "AM" : "PM"}`;
}
