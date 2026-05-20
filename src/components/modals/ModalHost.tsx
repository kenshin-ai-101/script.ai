"use client";

import { useEffect, useState } from "react";

import { FdxImportModal } from "@/components/modals/FdxImportModal";
import { SettingsModal } from "@/components/modals/SettingsModal";
import { Dl, type ModalState } from "@/lib/modals/dl";

export function ModalHost() {
  const [state, setState] = useState<ModalState | null>(null);

  useEffect(() => {
    setState(Dl.getState());
    return Dl.subscribe(() => setState(Dl.getState()));
  }, []);

  if (!state) return null;

  if (state.id === "fdx-import") {
    return <FdxImportModal onClose={() => Dl.close()} />;
  }

  if (state.id === "settings") {
    return (
      <SettingsModal
        initialTab={state.props.tab ?? "account"}
        onClose={() => Dl.close()}
      />
    );
  }

  return null;
}
