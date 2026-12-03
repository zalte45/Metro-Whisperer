import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { JourneyProvider } from "@/context/JourneyContext";
import { SettingsProvider } from "@/context/SettingsContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "Metro Whisperer",
  description:
    "Helps Pune Metro passengers, especially deaf and hard-of-hearing riders, follow live translated announcements with captions, vibration alerts, and clear journey updates.",
};

export const viewport: Viewport = {
  themeColor: "#071b2e",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SettingsProvider>
          <JourneyProvider>{children}</JourneyProvider>
        </SettingsProvider>
      </body>
    </html>
  );
}
