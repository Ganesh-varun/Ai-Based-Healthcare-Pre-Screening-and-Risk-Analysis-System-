'use client';

import React, { useState } from "react";
import "@fontsource-variable/inter/index.css";
import "./globals.css";

import { BottomNav } from "@/components/layout/BottomNav";
import { SettingsDrawer } from "@/components/layout/SettingsDrawer";
import { ToastProvider } from "@/components/ui/Toast";
import { AmbientBackground } from "@/components/layout/AmbientBackground";



export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  return (
    <html lang="en" suppressHydrationWarning>
      <body style={{fontFamily:"'Inter Variable', sans-serif"}}>
        <ToastProvider>
          <AmbientBackground />
          <aside className="relative z-40 bg-slate-900 text-white text-center text-xs p-2">Academic demo · Dummy data only · No medical diagnosis, emergency dispatch or real bookings</aside>
          {children}
          <BottomNav onSettingsClick={() => setIsSettingsOpen(true)} />
          <SettingsDrawer
            isOpen={isSettingsOpen}
            onClose={() => setIsSettingsOpen(false)}
          />
        </ToastProvider>
      </body>
    </html>
  );
}
