"use client";

import { EasyRegisterModal } from "./easy-register-modal";
import type { TournamentFormat } from "@/lib/types";

export function RegisterSquadModal({
  tournamentSlug,
  tournamentTitle,
  tournamentFormat = "SQUAD",
  open,
  onClose,
  onSuccess,
}: {
  tournamentSlug: string;
  tournamentTitle: string;
  tournamentFormat?: TournamentFormat;
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) {
  return (
    <EasyRegisterModal
      target={{
        kind: "TOURNAMENT",
        idOrSlug: tournamentSlug,
        title: tournamentTitle,
        format: tournamentFormat,
      }}
      open={open}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}
