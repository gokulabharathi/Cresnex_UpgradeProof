import React from "react";
import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "Cresnex UpgradeProof | Smart Contract Upgrade Safety Verification & Governance",
  description: "Enterprise-Grade EVM Proxy Upgrade Verification Engine, Storage Diff Analyzer, and Multi-Sig Governance Gate",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#090d16] text-slate-100 antialiased selection:bg-blue-500 selection:text-white">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}