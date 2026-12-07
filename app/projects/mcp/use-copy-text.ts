"use client";

import { useState } from "react";

export function useCopyText(text: string, subject: "Token" | "Prompt" | "Command" | "Server URL") {
  const [copyStatus, setCopyStatus] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus(`${subject} copied.`);
    } catch {
      setCopyStatus(`Select the ${subject.toLowerCase()} and copy it manually.`);
    }
  }

  return { copy, copyStatus };
}
