"use client";

import JsBarcode from "jsbarcode";
import { useEffect, useRef } from "react";

export const Barcode = ({ value, height = 40, width = 1.4, showText = true }: { value: string; height?: number; width?: number; showText?: boolean }) => {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (ref.current) JsBarcode(ref.current, value, { format: "CODE128", height, width, displayValue: showText, fontSize: 11, margin: 0, background: "transparent", lineColor: "#1a162f" });
  }, [value, height, width, showText]);
  return <svg ref={ref} aria-label={`Barcode ${value}`} />;
};
