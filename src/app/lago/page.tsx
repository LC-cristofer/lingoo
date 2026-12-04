"use client";

import { AreaScreen } from "@/components/area/AreaScreen";
import { LAGO_INTERIOR } from "@/world/lago-interior";

// Inside the Lago das Descobertas. A client page, like the tower's and the garden's: the interior holds functions, which a server page could not hand down.
export default function LagoPage() {
  return <AreaScreen area="lago" interior={LAGO_INTERIOR} />;
}
