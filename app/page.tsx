"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Lock, Unlock, Shield } from "lucide-react";
import { EncodePanel } from "@/components/encode-panel";
import { DecodePanel } from "@/components/decode-panel";

type Tab = "encode" | "decode";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<Tab>("encode");

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* App Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="mx-auto max-w-4xl px-4">
          <div className="flex items-center justify-between h-14">
            {/* Logo */}
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 border border-primary/20">
                <Shield className="h-4 w-4 text-primary" />
              </div>
              <span className="font-semibold text-foreground text-sm">
                BitShadow
              </span>
            </div>

            {/* Tabs */}
            <div className="flex items-center bg-secondary/50 rounded-lg p-1">
              <button
                onClick={() => setActiveTab("encode")}
                className={cn(
                  "flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-medium transition-all",
                  activeTab === "encode"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Lock className="h-4 w-4" />
                Codificar
              </button>
              <button
                onClick={() => setActiveTab("decode")}
                className={cn(
                  "flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-medium transition-all",
                  activeTab === "decode"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Unlock className="h-4 w-4" />
                Descodificar
              </button>
            </div>

            {/* Spacer for balance */}
            <div className="w-24" />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {activeTab === "encode" ? <EncodePanel /> : <DecodePanel />}
      </main>
    </div>
  );
}
