import type { Metadata } from "next";
import "@fontsource-variable/inter";
import { themeStorageKey } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Label Studio", template: "%s | Label Studio" },
  description: "Internal workspace for active ingredient labels.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="min-h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `
          try {
            const theme = localStorage.getItem(${JSON.stringify(themeStorageKey)});
            if (theme === "light" || theme === "dark") {
              document.documentElement.dataset.theme = theme;
            }
          } catch {}
        ` }} />
      </head>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
