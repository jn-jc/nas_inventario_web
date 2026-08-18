import { useEffect, useState } from "react";
import { formatMoney, parseMoney } from "../../utils/money";
export function MoneyInput({ label, value, onChange }: { label: string; value: string | number; onChange: (value: string | number) => void }) {
  const [focused, setFocused] = useState(false);
  const [display, setDisplay] = useState(formatMoney(value));
  useEffect(() => { if (!focused) setDisplay(formatMoney(value)); }, [value, focused]);
  return <label>{label}<input type="text" inputMode="decimal" value={display} onFocus={() => { setFocused(true); setDisplay(parseMoney(value)?.toString() || ""); }} onChange={(event) => setDisplay(event.target.value)} onBlur={() => { const parsed = parseMoney(display); setFocused(false); setDisplay(parsed === null ? "" : formatMoney(parsed)); onChange(parsed === null ? "" : parsed); }} /></label>;
}
