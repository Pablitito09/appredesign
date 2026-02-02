"use client";

import { useState } from "react";
import { Eye, EyeOff, Check, ShieldCheck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PasswordInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  showStrength?: boolean;
  label?: string;
  description?: string;
}

export function PasswordInput({
  value,
  onChange,
  placeholder = "Introduza a chave de encriptação",
  showStrength = true,
  label = "Chave de Encriptação",
  description,
}: PasswordInputProps) {
  const [showPassword, setShowPassword] = useState(false);

  const hasMinLength = value.length >= 8;
  const hasNumber = /[0-9]/.test(value);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-primary" />
          {label}
        </label>
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
        <div className="relative">
          <Input
            type={showPassword ? "text" : "password"}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="pr-12 font-mono"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8"
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {/* Password Requirements */}
      {showStrength && value && (
        <div className="space-y-2">
          <RequirementItem met={hasMinLength} text="Pelo menos 8 caracteres" />
          <RequirementItem met={hasNumber} text="Adicionar números" />
        </div>
      )}
    </div>
  );
}

function RequirementItem({ met, text }: { met: boolean; text: string }) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 text-xs",
        met ? "text-primary" : "text-muted-foreground"
      )}
    >
      {met ? (
        <Check className="h-3 w-3 text-primary" />
      ) : (
        <div className="h-3 w-3 rounded-full border border-muted-foreground/30" />
      )}
      {text}
    </div>
  );
}
