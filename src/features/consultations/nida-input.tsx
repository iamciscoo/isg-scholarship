"use client";

import { useState } from "react";
import { formatNida } from "@/lib/validation/passport-assistance";

/** Keeps the number grouped 8-5-5-2 as it is typed. */
export function NidaInput({ defaultValue }: { defaultValue: string }) {
  const [value, setValue] = useState(formatNida(defaultValue));
  return (
    <input
      name="number"
      value={value}
      onChange={(event) => setValue(formatNida(event.target.value))}
      inputMode="numeric"
      maxLength={23}
      required
    />
  );
}