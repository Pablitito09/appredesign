"use client";

import { useState, useCallback } from "react";
import { ImageDropzone } from "@/components/image-dropzone";
import { PasswordInput } from "@/components/password-input";
import { ImageAnalysisDisplay } from "@/components/image-analysis";
import { ProcessStepper, type Step } from "@/components/process-stepper";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ImageIcon,
  MessageSquare,
  Key,
  Download,
  Lock,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Info,
  FileDown,
  RotateCcw,
  Shield,
  Eye,
  EyeOff,
  Sparkles,
  Binary,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  encodeMessage,
  imageDataToBlob,
  createDownloadUrl,
  canFitMessage,
  type ImageAnalysis,
  type EncodeStats,
} from "@/lib/steganography";
import { encryptMessage, packEncryptedData } from "@/lib/crypto";

const STEPS: Step[] = [
  {
    id: "image",
    title: "Imagem",
    description: "Carregar imagem",
    icon: ImageIcon,
  },
  {
    id: "message",
    title: "Mensagem",
    description: "Texto a ocultar",
    icon: MessageSquare,
  },
  {
    id: "encrypt",
    title: "Encriptar",
    description: "Chave AES-256",
    icon: Key,
  },
  {
    id: "download",
    title: "Transferir",
    description: "Guardar imagem",
    icon: Download,
  },
];

export function EncodePanel() {
  const [currentStep, setCurrentStep] = useState(0);
  const [imageState, setImageState] = useState<{
    file: File;
    imageData: globalThis.ImageData;
    width: number;
    height: number;
    preview: string;
    analysis: ImageAnalysis;
  } | null>(null);
  const [message, setMessage] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState(""); // Declare confirmPassword variable
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    downloadUrl?: string;
    stats?: EncodeStats;
    error?: string;
  } | null>(null);
  const [showPreview, setShowPreview] = useState(false);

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
    if (!imageState || !message || !password) return;

    setIsProcessing(true);
    setResult(null);

    try {
      const encrypted = await encryptMessage(message, password);
      const packedData = packEncryptedData(encrypted);

      const fitCheck = canFitMessage(
        packedData.length,
        imageState.width,
        imageState.height
      );

      if (!fitCheck.canFit) {
        throw new Error(
          `Mensagem demasiado grande. Necessario: ${fitCheck.required} bytes, Disponivel: ${fitCheck.available} bytes`
        );
      }

      const encodeResult = encodeMessage(imageState.imageData, packedData);

      if (!encodeResult.success) {
        throw new Error(encodeResult.error || "Erro ao codificar mensagem");
      }

      const blob = await imageDataToBlob(encodeResult.imageData);
      const downloadUrl = createDownloadUrl(blob);

      setResult({
        success: true,
        downloadUrl,
        stats: encodeResult.stats,
      });

      setCurrentStep(3);
    } catch (error) {
      setResult({
        success: false,
        error: error instanceof Error ? error.message : "Erro desconhecido",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!result?.downloadUrl) return;

    const a = document.createElement("a");
    a.href = result.downloadUrl;
    a.download = `bitshadow_${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleReset = () => {
    if (imageState?.preview) {
      URL.revokeObjectURL(imageState.preview);
    }
    if (result?.downloadUrl) {
      URL.revokeObjectURL(result.downloadUrl);
    }
    setImageState(null);
    setMessage("");
    setPassword("");
    setResult(null);
    setCurrentStep(0);
  };

  const MESSAGE_CHAR_LIMIT = 100;
  const isOverLimit = message.length > MESSAGE_CHAR_LIMIT;

  const canProceedToStep = (step: number): boolean => {
    switch (step) {
      case 1:
        return !!imageState;
      case 2:
        return !!imageState && message.length > 0 && !isOverLimit;
      case 3:
        return (
          !!imageState &&
          message.length > 0 &&
          !isOverLimit &&
          password.length >= 8 &&
          /[0-9]/.test(password)
        );
      default:
        return true;
    }
  };

  const messageByteLength = new TextEncoder().encode(message).length;
  const fitInfo = imageState
    ? canFitMessage(messageByteLength * 3, imageState.width, imageState.height)
    : null;

  return (
    <div className="py-6">
      <div className="mx-auto max-w-4xl px-4">
        {/* Stepper */}
        <div className="mb-6">
          <ProcessStepper steps={STEPS} currentStep={currentStep} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Form */}
          <div className="lg:col-span-2 space-y-4">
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
                        Imagem de cobertura para a mensagem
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

            {/* Step 2: Message Input */}
            <Card
              className={cn(
                "transition-all",
                currentStep === 1 && "ring-2 ring-primary/50",
                currentStep < 1 && "opacity-60"
              )}
            >
              <CardHeader className="py-4">
                <div className="flex items-center justify-between">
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
                        Mensagem Secreta
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Texto a encriptar e ocultar
                      </CardDescription>
                    </div>
                  </div>
                  {message && currentStep !== 1 && currentStep > 1 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setCurrentStep(1)}
                    >
                      Editar
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-3">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-foreground">
                        Mensagem
                      </label>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 text-xs"
                        onClick={() => setShowPreview(!showPreview)}
                      >
                        {showPreview ? (
                          <EyeOff className="h-3 w-3 mr-1" />
                        ) : (
                          <Eye className="h-3 w-3 mr-1" />
                        )}
                        {showPreview ? "Ocultar" : "Ver"}
                      </Button>
                    </div>
                    <Textarea
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Escreva a sua mensagem secreta..."
                      className={cn(
                        "min-h-24 font-mono text-sm resize-y",
                        showPreview && "blur-sm select-none"
                      )}
                      disabled={currentStep < 1}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span className={cn(isOverLimit && "text-destructive")}>
                      <strong
                        className={cn(
                          "text-foreground",
                          isOverLimit && "text-destructive"
                        )}
                      >
                        {message.length}
                      </strong>
                      /{MESSAGE_CHAR_LIMIT} caracteres
                    </span>
                    {fitInfo && !isOverLimit && (
                      <span
                        className={cn(
                          fitInfo.canFit ? "text-primary" : "text-destructive"
                        )}
                      >
                        {fitInfo.canFit ? (
                          <>
                            <CheckCircle2 className="inline h-3 w-3 mr-1" />
                            {fitInfo.percentage.toFixed(1)}% usado
                          </>
                        ) : (
                          <>
                            <AlertCircle className="inline h-3 w-3 mr-1" />
                            Muito grande
                          </>
                        )}
                      </span>
                    )}
                  </div>

                  {isOverLimit && (
                    <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 text-amber-400 flex-shrink-0 mt-0.5" />
                        <p className="text-amber-400 text-xs">
                          Limite de {MESSAGE_CHAR_LIMIT} caracteres (Versao
                          Lite)
                        </p>
                      </div>
                    </div>
                  )}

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
                        onClick={() => setCurrentStep(2)}
                        disabled={!canProceedToStep(2)}
                      >
                        Continuar
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Step 3: Encryption */}
            <Card
              className={cn(
                "transition-all",
                currentStep === 2 && "ring-2 ring-primary/50",
                currentStep < 2 && "opacity-60"
              )}
            >
              <CardHeader className="py-4">
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      "flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold",
                      currentStep >= 2
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-muted-foreground"
                    )}
                  >
                    {currentStep > 2 ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      "3"
                    )}
                  </div>
                  <div>
                    <CardTitle className="text-base">
                      Chave de Encriptacao
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Password AES-256
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-3">
                  <PasswordInput
                    value={password}
                    onChange={setPassword}
                    showStrength={currentStep >= 2}
                    description="Guarde esta chave em seguranca!"
                  />

                  {currentStep === 2 && (
                    <div className="flex items-center justify-between pt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentStep(1)}
                      >
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Voltar
                      </Button>
                      <Button
                        size="sm"
                        onClick={handleProcess}
                        disabled={!canProceedToStep(3) || isProcessing}
                      >
                        {isProcessing ? (
                          <>
                            <div className="h-4 w-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-2" />
                            A processar...
                          </>
                        ) : (
                          <>
                            <Sparkles className="mr-2 h-4 w-4" />
                            Codificar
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

            {/* Step 4: Result & Download */}
            {result?.success && (
              <Card className="ring-2 ring-primary/50 bg-primary/5">
                <CardHeader className="py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                    <div>
                      <CardTitle className="text-base text-primary">
                        Mensagem Codificada!
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Pronta para transferir
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-4">
                    {result.downloadUrl && (
                      <div className="relative rounded-lg border border-border bg-card overflow-hidden">
                        <div className="aspect-video relative flex items-center justify-center bg-secondary/30">
                          <img
                            src={result.downloadUrl || "/placeholder.svg"}
                            alt="Imagem com mensagem oculta"
                            className="max-h-full max-w-full object-contain"
                          />
                        </div>
                      </div>
                    )}

                    {result.stats && (
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="p-2 rounded bg-secondary/50">
                          <p className="text-muted-foreground">Bits</p>
                          <p className="font-medium">
                            {result.stats.encodedBits.toLocaleString("pt-PT")}
                          </p>
                        </div>
                        <div className="p-2 rounded bg-secondary/50">
                          <p className="text-muted-foreground">Capacidade</p>
                          <p className="font-medium">
                            {result.stats.capacityUsed.toFixed(1)}%
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="flex gap-2">
                      <Button className="flex-1" size="sm" onClick={handleDownload}>
                        <FileDown className="mr-2 h-4 w-4" />
                        Transferir
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleReset}
                      >
                        <RotateCcw className="mr-2 h-4 w-4" />
                        Nova
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {imageState && (
              <ImageAnalysisDisplay
                analysis={imageState.analysis}
                messageLength={messageByteLength * 3}
              />
            )}

            <Card>
              <CardHeader className="py-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Shield className="h-4 w-4 text-primary" />
                  Seguranca
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <ul className="space-y-2 text-xs text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-3 w-3 text-primary flex-shrink-0 mt-0.5" />
                    <span>AES-256-GCM</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-3 w-3 text-primary flex-shrink-0 mt-0.5" />
                    <span>100K iteracoes PBKDF2</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-3 w-3 text-primary flex-shrink-0 mt-0.5" />
                    <span>Processamento local</span>
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
