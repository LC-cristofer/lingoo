"use client";

import { AreaScreen } from "@/components/area/AreaScreen";
import { JARDIM_INTERIOR } from "@/world/jardim-interior";

// Inside the Jardim das Cores. A client page, like the tower's: the interior holds functions, which a server page could not hand down.
export default function JardimPage() {
  return <AreaScreen area="cores" interior={JARDIM_INTERIOR} />;
}
