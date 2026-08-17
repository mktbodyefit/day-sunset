"use client";

import { useEffect } from "react";
import { trackMetaEvent } from "@/lib/meta-pixel";

/** Dispara AddToCart uma vez ao entrar no checkout, quando o Pixel já carregou. */
export default function MetaPixelAddToCart() {
  useEffect(() => {
    let tries = 0;
    const id = window.setInterval(() => {
      tries += 1;
      if (typeof window.fbq === "function") {
        trackMetaEvent("AddToCart");
        window.clearInterval(id);
      } else if (tries > 40) {
        window.clearInterval(id);
      }
    }, 50);

    return () => window.clearInterval(id);
  }, []);

  return null;
}

