export const formatMoney = (value: string | number | null | undefined) =>
  `$${new Intl.NumberFormat("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value) || 0)}`;

export const parseMoney = (value: string | number) => {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  let raw = value.replace(/[$\s]/g, "").trim();
  if (!raw) return null;
  if (raw.includes(",")) raw = raw.replace(/\./g, "").replace(",", ".");
  else if ((raw.match(/\./g) || []).length > 1) {
    const parts = raw.split(".");
    raw = parts.slice(0, -1).join("") + "." + parts[parts.length - 1];
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
};
