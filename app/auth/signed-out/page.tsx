import type { Metadata } from "next";
import { MessageScreen } from "@/components/studio/message-screen";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Signed out" };

export default function SignedOutPage() {
  return (
    <MessageScreen title="Signed out" centered>
      <p>Your Label Studio session has ended.</p>
      <form method="get" action="/" className="mt-6">
        <input type="hidden" name="switch" value="1" />
        <Button type="submit" size="lg">Sign in with y4account</Button>
      </form>
    </MessageScreen>
  );
}
