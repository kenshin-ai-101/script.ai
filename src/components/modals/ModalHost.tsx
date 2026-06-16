"use client";

import { useEffect, useState } from "react";

import { CommunityContactModal } from "@/components/modals/CommunityContactModal";
import { CreditsModal } from "@/components/modals/CreditsModal";
import { FeedbackModal } from "@/components/modals/FeedbackModal";
import { FdxImportModal } from "@/components/modals/FdxImportModal";
import { NewProjectModal } from "@/components/modals/NewProjectModal";
import { ReferralsModal } from "@/components/modals/ReferralsModal";
import { SettingsModal } from "@/components/modals/SettingsModal";
import { SubscriptionModal } from "@/components/modals/SubscriptionModal";
import { openSubscriptionLimitModal } from "@/lib/modals/create-project-flow";
import { Dl, type ModalState } from "@/lib/modals/dl";

export function ModalHost() {
  const [state, setState] = useState<ModalState | null>(null);

  useEffect(() => {
    setState(Dl.getState());
    return Dl.subscribe(() => setState(Dl.getState()));
  }, []);

  useEffect(() => {
    const onLimit = (event: Event) => {
      const detail = (event as CustomEvent<{ type?: string }>).detail;
      const reason =
        detail?.type === "invite_limit" ? "invite_limit" : "project_limit";
      openSubscriptionLimitModal(reason);
    };
    window.addEventListener("subscription-limit-reached", onLimit);
    return () =>
      window.removeEventListener("subscription-limit-reached", onLimit);
  }, []);

  if (!state) return null;

  if (state.id === "fdx-import") {
    return <FdxImportModal onClose={() => Dl.close()} />;
  }

  if (state.id === "settings") {
    return (
      <SettingsModal
        initialTab={state.props.tab ?? "profile"}
        onClose={() => Dl.close()}
      />
    );
  }

  if (state.id === "referrals") {
    return <ReferralsModal onClose={() => Dl.close()} />;
  }

  if (state.id === "credits") {
    return <CreditsModal onClose={() => Dl.close()} />;
  }

  if (state.id === "new-project") {
    return (
      <NewProjectModal
        onSuccess={state.props.onSuccess}
        quotaPrechecked={state.props.quotaPrechecked}
        onClose={() => Dl.close()}
      />
    );
  }

  if (state.id === "subscription") {
    return (
      <SubscriptionModal
        reason={state.props.reason}
        onClose={() => Dl.close()}
      />
    );
  }

  if (state.id === "community") {
    return <CommunityContactModal onClose={() => Dl.close()} />;
  }

  if (state.id === "feedback") {
    return <FeedbackModal onClose={() => Dl.close()} />;
  }

  return null;
}
