"use client";

import { Button } from "@/components/ui/button";
import { MessageScreen } from "@/components/studio/message-screen";

export default function ProjectsError({ retry }: { retry: () => void }) {
  return (
    <MessageScreen title="Couldn’t load projects">
      <p>Try again. If the problem continues, contact the workspace administrator.</p>
      <Button type="button" className="mt-6" onClick={retry}>Try again</Button>
    </MessageScreen>
  );
}
