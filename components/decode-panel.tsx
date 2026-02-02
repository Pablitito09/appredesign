"use client";

import { useState, useCallback } from "react";
import { ImageDropzone } from "@/components/image-dropzone";
import { PasswordInput } from "@/components/password-input";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Unlock,
  ImageIcon,
  Key,
  CheckCircle2,
  AlertCircle,
  Shield,
  Eye,
  EyeOff,
  Copy,
  RotateCcw,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  decodeMessage,
  type ImageAnalysis,
} from "@/lib/steganography";
import {
  decryptMessage,
  unpackEncryptedData,
} from "@/lib/crypto";

export function DecodePanel() {
  const [currentStep, setCurrentStep] = useState(0);
  const [imageState, setImageState] = useState<{
    file: File;
    imageData: globalThis.ImageData;
    width: number;
    height: number;
    preview: string;
    analysis: ImageAnalysis;
  } | null>(null);
  const [password, setPassword] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    message?: string;
    error?: string;
  } | null>(null);
  const [showMessage, setShowMessage] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleImageLoad = useCallback(
    (data: {
      file: File;
      imageData: globalThis.ImageData;
      width: number;
      height: number;
      preview: string;
      analysis: ImageAnalysis;
    }) => {
      setImageState(data);
      setResult(null);
    },
    []
  );

  const handleClearImage = useCallback(() => {
    if (imageState?.preview) {
      URL.revokeObjectURL(imageState.preview);
    }
    setImageState(null);
    setResult(null);
  }, [imageState]);

  const handleProcess = async () => {
    if (!imageState || !password) return;

    setIsProcessing(true);
    setResult(null);

    try {
      // 1. Extrair dados da imagem
      const decodeResult = decodeMessage(imageState.imageData);

      if (!decodeResult.success || !decodeResult.data) {
        throw new Error(decodeResult.error || "Nenhuma mensagem encontrada na imagem");
      }

      // 2. Desempacotar dados encriptados
      const encryptedData = unpackEncryptedData(decodeResult.data);

      // 3. Desencriptar mensagem
      const message = await decryptMessage(encryptedData, password);

      setResult({
        success: true,
        message,
      });

      setCurrentStep(2);
    } catch (error) {
      setResult({
        success: false,
        error: error instanceof Error ? error.message : "Erro ao descodificar",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCopy = async () => {
    if (!result?.message) return;
    
    try {
      await navigator.clipboard.writeText(result.message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handleReset = () => {
    if (imageState?.preview) {
      URL.revokeObjectURL(imageState.preview);
    }
    setImageState(null);
    setPassword("");
    setResult(null);
    setCurrentStep(0);
    setShowMessage(false);
  };

  return (
    <div className="py-6">
      <div className="mx-auto max-w-2xl px-4">
        <div className="space-y-4">
          {/* Step 1: Image Selection */}
          <Card
            className={cn(
              "transition-all",
              currentStep === 0 && "ring-2 ring-primary/50"
            )}
          >
            <CardHeader className="py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      "flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold",
                      currentStep >= 0
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-muted-foreground"
                    )}
                  >
                    {currentStep > 0 ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      "1"
                    )}
                  </div>
                  <div>
                    <CardTitle className="text-base">
                      Selecionar Imagem
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Imagem com mensagem oculta
                    </CardDescription>
                  </div>
                </div>
                {imageState && currentStep !== 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setCurrentStep(0)}
                  >
                    Editar
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <ImageDropzone
                onImageLoad={handleImageLoad}
                currentImage={imageState?.preview}
                onClear={handleClearImage}
                disabled={currentStep !== 0}
              />

              {imageState && currentStep === 0 && (
                <div className="mt-4 flex justify-end">
                  <Button size="sm" onClick={() => setCurrentStep(1)}>
                    Continuar
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Step 2: Password & Decode */}
          <Card
            className={cn(
              "transition-all",
              currentStep === 1 && "ring-2 ring-primary/50",
              currentStep < 1 && "opacity-60"
            )}
          >
            <CardHeader className="py-4">
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold",
                    currentStep >= 1
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-muted-foreground"
                  )}
                >
                  {currentStep > 1 ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    "2"
                  )}
                </div>
                <div>
                  <CardTitle className="text-base">
                    Chave de Desencriptacao
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Password usada na codificacao
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-3">
<PasswordInput
  value={password}
  onChange={setPassword}
  showStrength={false}
  description="Introduza a chave usada para codificar"
/>

                {currentStep === 1 && (
                  <div className="flex items-center justify-between pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentStep(0)}
                    >
                      <ArrowLeft className="mr-2 h-4 w-4" />
                      Voltar
                    </Button>
                    <Button
                      size="sm"
                      onClick={handleProcess}
                      disabled={!password || isProcessing}
                    >
                      {isProcessing ? (
                        <>
                          <div className="h-4 w-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-2" />
                          A processar...
                        </>
                      ) : (
                        <>
                          <Unlock className="mr-2 h-4 w-4" />
                          Descodificar
                        </>
                      )}
                    </Button>
                  </div>
                )}

                {result && !result.success && (
                  <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                    <div className="flex items-center gap-2 text-destructive text-sm">
                      <AlertCircle className="h-4 w-4" />
                      <span>{result.error}</span>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Step 3: Result */}
          {result?.success && (
            <Card className="ring-2 ring-primary/50 bg-primary/5">
              <CardHeader className="py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <CheckCircle2 className="h-4 w-4" />
                  </div>
                  <div>
                    <CardTitle className="text-base text-primary">
                      Mensagem Descodificada!
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Mensagem extraida com sucesso
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-4">
                  <div className="relative">
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-medium text-foreground">
                        Mensagem
                      </label>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 text-xs"
                          onClick={() => setShowMessage(!showMessage)}
                        >
                          {showMessage ? (
                            <EyeOff className="h-3 w-3 mr-1" />
                          ) : (
                            <Eye className="h-3 w-3 mr-1" />
                          )}
                          {showMessage ? "Ocultar" : "Ver"}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 text-xs"
                          onClick={handleCopy}
                        >
                          <Copy className="h-3 w-3 mr-1" />
                          {copied ? "Copiado!" : "Copiar"}
                        </Button>
                      </div>
                    </div>
                    <div
                      className={cn(
                        "p-4 rounded-lg bg-secondary/50 border border-border font-mono text-sm min-h-24",
                        !showMessage && "blur-sm select-none"
                      )}
                    >
                      {result.message}
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleReset}
                    className="w-full bg-transparent"
                  >
                    <RotateCcw className="mr-2 h-4 w-4" />
                    Nova Descodificacao
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Info Card */}
          <Card>
            <CardHeader className="py-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Shield className="h-4 w-4 text-primary" />
                Informacao
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-3 w-3 text-primary flex-shrink-0 mt-0.5" />
                  <span>Use a mesma password da codificacao</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-3 w-3 text-primary flex-shrink-0 mt-0.5" />
                  <span>A imagem deve estar em formato PNG</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-3 w-3 text-primary flex-shrink-0 mt-0.5" />
                  <span>Processamento 100% local</span>
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
