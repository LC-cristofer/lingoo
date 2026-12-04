"use client";

import { AreaScreen } from "@/components/area/AreaScreen";
import { TORRE_INTERIOR } from "@/world/torre-interior";

// Inside the Torre dos Números. A client page: the interior holds functions, which a server page could not hand down.
export default function TorrePage() {
  return <AreaScreen area="numeros" interior={TORRE_INTERIOR} />;
}
