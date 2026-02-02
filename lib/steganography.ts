/**
 * Esteganografia Library - LSB (Least Significant Bit) Method
 *
 * Este módulo implementa esteganografia usando o método LSB, que modifica
 * os bits menos significativos dos pixels de uma imagem para ocultar dados.
 *
 * Como funciona o LSB:
 * - Cada pixel numa imagem RGB tem 3 canais (R, G, B), cada um com 8 bits (0-255)
 * - O bit menos significativo (LSB) de cada canal contribui minimamente para a cor
 * - Modificar o LSB causa uma alteração imperceptível ao olho humano
 * - Podemos assim ocultar 3 bits por pixel (1 bit por canal)
 *
 * Estrutura dos dados ocultos:
 * - Header (32 bits): Tamanho da mensagem em bytes
 * - Payload: Dados da mensagem convertidos em bits
 * - Terminator: Sequência especial para validação
 */

// Constantes
const HEADER_BITS = 32; // 32 bits para armazenar o tamanho (até 4GB)
const BITS_PER_CHANNEL = 1; // Número de bits a usar por canal
const CHANNELS_PER_PIXEL = 3; // R, G, B (ignoramos Alpha para compatibilidade)
const MAGIC_HEADER = "STEG"; // Identificador para validar dados

/**
 * Converte uma string para um array de bits
 */
export function stringToBits(str: string): number[] {
  const bits: number[] = [];
  const encoder = new TextEncoder();
  const bytes = encoder.encode(str);

  for (let i = 0; i < bytes.length; i++) {
    for (let j = 7; j >= 0; j--) {
      bits.push((bytes[i] >> j) & 1);
    }
  }

  return bits;
}

/**
 * Converte um array de bits para string
 */
export function bitsToString(bits: number[]): string {
  const bytes: number[] = [];

  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8 && i + j < bits.length; j++) {
      byte = (byte << 1) | bits[i + j];
    }
    bytes.push(byte);
  }

  const decoder = new TextDecoder();
  return decoder.decode(new Uint8Array(bytes));
}

/**
 * Converte um número para um array de bits de tamanho fixo
 */
export function numberToBits(num: number, bitCount: number): number[] {
  const bits: number[] = [];
  for (let i = bitCount - 1; i >= 0; i--) {
    bits.push((num >> i) & 1);
  }
  return bits;
}

/**
 * Converte um array de bits para número
 */
export function bitsToNumber(bits: number[]): number {
  let num = 0;
  for (let i = 0; i < bits.length; i++) {
    num = (num << 1) | bits[i];
  }
  return num;
}

/**
 * Calcula a capacidade máxima de uma imagem em bytes
 */
export function calculateCapacity(
  width: number,
  height: number
): {
  totalPixels: number;
  totalBits: number;
  totalBytes: number;
  usableBytes: number;
} {
  const totalPixels = width * height;
  const totalBits = totalPixels * CHANNELS_PER_PIXEL * BITS_PER_CHANNEL;
  const totalBytes = Math.floor(totalBits / 8);
  // Reservamos espaço para o header (4 bytes para magic + 4 bytes para tamanho)
  const usableBytes = totalBytes - 8;

  return {
    totalPixels,
    totalBits,
    totalBytes,
    usableBytes: Math.max(0, usableBytes),
  };
}

/**
 * Verifica se uma mensagem cabe numa imagem
 */
export function canFitMessage(
  messageLength: number,
  imageWidth: number,
  imageHeight: number
): { canFit: boolean; required: number; available: number; percentage: number } {
  const capacity = calculateCapacity(imageWidth, imageHeight);
  const canFit = messageLength <= capacity.usableBytes;

  return {
    canFit,
    required: messageLength,
    available: capacity.usableBytes,
    percentage:
      capacity.usableBytes > 0
        ? Math.min(100, (messageLength / capacity.usableBytes) * 100)
        : 100,
  };
}

/**
 * Codifica uma mensagem numa imagem usando LSB
 *
 * @param imageData - ImageData do canvas
 * @param message - Mensagem a ocultar
 * @returns ImageData modificado com a mensagem oculta
 */
export function encodeMessage(
  imageData: ImageData,
  message: string
): { success: boolean; imageData: ImageData; error?: string; stats?: EncodeStats } {
  const capacity = calculateCapacity(imageData.width, imageData.height);

  // Prepara a mensagem com header
  const fullMessage = MAGIC_HEADER + message;
  const messageBits = stringToBits(fullMessage);
  const lengthBits = numberToBits(messageBits.length, HEADER_BITS);

  // Combina length + message bits
  const allBits = [...lengthBits, ...messageBits];

  // Verifica se cabe
  if (allBits.length > capacity.totalBits) {
    return {
      success: false,
      imageData,
      error: `Mensagem demasiado grande. Necessário: ${Math.ceil(allBits.length / 8)} bytes, Disponível: ${capacity.usableBytes} bytes`,
    };
  }

  // Clona o imageData para não modificar o original
  const newData = new Uint8ClampedArray(imageData.data);
  let bitIndex = 0;

  // Percorre os pixels e modifica os LSBs
  for (let i = 0; i < newData.length && bitIndex < allBits.length; i++) {
    // Ignora o canal alpha (cada 4º byte)
    if ((i + 1) % 4 === 0) continue;

    // Limpa o LSB e define o novo valor
    newData[i] = (newData[i] & 0xfe) | allBits[bitIndex];
    bitIndex++;
  }

  const stats: EncodeStats = {
    originalSize: message.length,
    encodedBits: allBits.length,
    pixelsModified: Math.ceil(allBits.length / CHANNELS_PER_PIXEL),
    totalPixels: capacity.totalPixels,
    capacityUsed: (allBits.length / capacity.totalBits) * 100,
  };

  return {
    success: true,
    imageData: new ImageData(newData, imageData.width, imageData.height),
    stats,
  };
}

/**
 * Descodifica uma mensagem de uma imagem
 *
 * @param imageData - ImageData do canvas
 * @returns Mensagem extraída ou erro
 */
export function decodeMessage(imageData: ImageData): {
  success: boolean;
  message?: string;
  error?: string;
  stats?: DecodeStats;
} {
  const data = imageData.data;
  const extractedBits: number[] = [];

  // Primeiro, extrai os bits do header (tamanho)
  for (let i = 0; i < data.length && extractedBits.length < HEADER_BITS; i++) {
    if ((i + 1) % 4 === 0) continue; // Ignora alpha
    extractedBits.push(data[i] & 1);
  }

  if (extractedBits.length < HEADER_BITS) {
    return {
      success: false,
      error: "Imagem demasiado pequena para conter dados",
    };
  }

  // Obtém o tamanho da mensagem
  const messageLength = bitsToNumber(extractedBits.slice(0, HEADER_BITS));

  // Validação básica
  if (messageLength <= 0 || messageLength > data.length) {
    return {
      success: false,
      error: "Nenhuma mensagem oculta encontrada nesta imagem",
    };
  }

  // Extrai os bits da mensagem
  const totalBitsNeeded = HEADER_BITS + messageLength;
  extractedBits.length = 0;

  for (
    let i = 0;
    i < data.length && extractedBits.length < totalBitsNeeded;
    i++
  ) {
    if ((i + 1) % 4 === 0) continue;
    extractedBits.push(data[i] & 1);
  }

  if (extractedBits.length < totalBitsNeeded) {
    return {
      success: false,
      error: "Dados incompletos na imagem",
    };
  }

  // Converte os bits da mensagem para string
  const messageBits = extractedBits.slice(HEADER_BITS);
  const fullMessage = bitsToString(messageBits);

  // Verifica o magic header
  if (!fullMessage.startsWith(MAGIC_HEADER)) {
    return {
      success: false,
      error: "Nenhuma mensagem válida encontrada. A imagem pode não conter dados ocultos.",
    };
  }

  // Remove o magic header
  const message = fullMessage.substring(MAGIC_HEADER.length);

  const stats: DecodeStats = {
    extractedBits: messageBits.length,
    messageSize: message.length,
    headerValid: true,
  };

  return {
    success: true,
    message,
    stats,
  };
}

/**
 * Carrega uma imagem e retorna os dados do canvas
 */
export function loadImage(
  file: File
): Promise<{ imageData: ImageData; width: number; height: number; canvas: HTMLCanvasElement }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      const img = new Image();
      img.crossOrigin = "anonymous";

      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Não foi possível criar contexto do canvas"));
          return;
        }

        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, img.width, img.height);

        resolve({
          imageData,
          width: img.width,
          height: img.height,
          canvas,
        });
      };

      img.onerror = () => reject(new Error("Erro ao carregar a imagem"));
      img.src = e.target?.result as string;
    };

    reader.onerror = () => reject(new Error("Erro ao ler o ficheiro"));
    reader.readAsDataURL(file);
  });
}

/**
 * Converte ImageData para um blob PNG
 */
export function imageDataToBlob(
  imageData: ImageData
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement("canvas");
    canvas.width = imageData.width;
    canvas.height = imageData.height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      reject(new Error("Não foi possível criar contexto do canvas"));
      return;
    }

    ctx.putImageData(imageData, 0, 0);

    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("Erro ao criar blob da imagem"));
        }
      },
      "image/png",
      1.0
    );
  });
}

/**
 * Gera uma URL de download para uma imagem
 */
export function createDownloadUrl(blob: Blob): string {
  return URL.createObjectURL(blob);
}

/**
 * Analisa uma imagem para esteganografia
 */
export function analyzeImage(imageData: ImageData): ImageAnalysis {
  const { width, height, data } = imageData;
  const capacity = calculateCapacity(width, height);

  // Analisa a distribuição de LSBs
  let zeroBits = 0;
  let oneBits = 0;

  for (let i = 0; i < data.length; i++) {
    if ((i + 1) % 4 === 0) continue; // Ignora alpha
    if ((data[i] & 1) === 0) zeroBits++;
    else oneBits++;
  }

  const totalBits = zeroBits + oneBits;
  const lsbDistribution = {
    zeros: zeroBits,
    ones: oneBits,
    ratio: oneBits / totalBits,
  };

  // Calcula estatísticas de cor
  let totalR = 0,
    totalG = 0,
    totalB = 0;
  const pixelCount = width * height;

  for (let i = 0; i < data.length; i += 4) {
    totalR += data[i];
    totalG += data[i + 1];
    totalB += data[i + 2];
  }

  const averageColor = {
    r: Math.round(totalR / pixelCount),
    g: Math.round(totalG / pixelCount),
    b: Math.round(totalB / pixelCount),
  };

  return {
    width,
    height,
    totalPixels: pixelCount,
    capacity,
    lsbDistribution,
    averageColor,
    format: "RGBA",
    bitsPerPixel: 32,
  };
}

// Types
export interface EncodeStats {
  originalSize: number;
  encodedBits: number;
  pixelsModified: number;
  totalPixels: number;
  capacityUsed: number;
}

export interface DecodeStats {
  extractedBits: number;
  messageSize: number;
  headerValid: boolean;
}

export interface ImageAnalysis {
  width: number;
  height: number;
  totalPixels: number;
  capacity: ReturnType<typeof calculateCapacity>;
  lsbDistribution: {
    zeros: number;
    ones: number;
    ratio: number;
  };
  averageColor: {
    r: number;
    g: number;
    b: number;
  };
  format: string;
  bitsPerPixel: number;
}
