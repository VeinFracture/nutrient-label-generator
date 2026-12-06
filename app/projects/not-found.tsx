import Link from "next/link";
import { MessageScreen } from "@/components/studio/message-screen";
import { buttonVariants } from "@/components/ui/button";

export default function ProjectNotFound() {
  return (
    <MessageScreen title="Project not found">
      <p>Check the project link or open a project from the shared workspace.</p>
      <Link href="/projects" className={buttonVariants({ size: "lg", className: "mt-6" })}>All projects</Link>
    </MessageScreen>
  );
}
