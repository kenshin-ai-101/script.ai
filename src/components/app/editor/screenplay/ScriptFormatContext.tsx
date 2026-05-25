"use client";

import { createContext, useContext, type ReactNode } from "react";

import type { ScriptFormat } from "@/lib/project-script-ui";

const ScriptFormatContext = createContext<ScriptFormat>("hollywood");

export function ScriptFormatProvider({
  value,
  children,
}: {
  value: ScriptFormat;
  children: ReactNode;
}) {
  return (
    <ScriptFormatContext.Provider value={value}>
      {children}
    </ScriptFormatContext.Provider>
  );
}

export function useScriptFormat() {
  return useContext(ScriptFormatContext);
}

export const SCRIPT_FONT_FAMILY =
  "'Courier New', Courier, 'Noto Serif SC', 'Songti SC', 'Songti TC', SimSun, serif";
