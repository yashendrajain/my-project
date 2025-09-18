import { Platform } from 'react-native';

interface OCRResult {
  text: string;
  confidence: number;
  blocks: Array<{
    text: string;
    boundingBox: {
      x: number;
      y: number;
      width: number;
      height: number;
    };
  }>;
}

class OCRService {
  async extractTextFromImage(imageUri: string): Promise<OCRResult> {
    // For web platform, we'll simulate OCR since ML Kit is not available
    if (Platform.OS === 'web') {
      return this.simulateOCR();
    }

    // For native platforms, you would integrate ML Kit here
    // This is a placeholder for the actual ML Kit implementation
    return this.simulateOCR();
  }

  private simulateOCR(): OCRResult {
    // Simulate different medicine text extractions for demo purposes
    const sampleTexts = [
      {
        text: "IBUPROFEN 200mg\nGeneric Pharma\nPain Relief\nNSAID\n20 tablets",
        confidence: 0.92,
        blocks: [
          {
            text: "IBUPROFEN 200mg",
            boundingBox: { x: 10, y: 10, width: 200, height: 30 }
          },
          {
            text: "Generic Pharma",
            boundingBox: { x: 10, y: 50, width: 150, height: 20 }
          }
        ]
      },
      {
        text: "LISINOPRIL 10mg\nACE Inhibitor\nBlood Pressure\nRx Only\n30 tablets",
        confidence: 0.88,
        blocks: [
          {
            text: "LISINOPRIL 10mg",
            boundingBox: { x: 15, y: 15, width: 180, height: 25 }
          }
        ]
      },
      {
        text: "VITAMIN D3 1000 IU\nCholecalciferol\nDietary Supplement\n60 softgels",
        confidence: 0.95,
        blocks: [
          {
            text: "VITAMIN D3 1000 IU",
            boundingBox: { x: 20, y: 20, width: 190, height: 28 }
          }
        ]
      },
      {
        text: "ASPIRIN 81mg\nLow Dose\nCardio Protection\nEnteric Coated\n100 tablets",
        confidence: 0.90,
        blocks: [
          {
            text: "ASPIRIN 81mg",
            boundingBox: { x: 12, y: 12, width: 160, height: 26 }
          }
        ]
      }
    ];

    // Return a random sample for demo
    return sampleTexts[Math.floor(Math.random() * sampleTexts.length)];
  }

  async preprocessImage(imageUri: string): Promise<string> {
    // Image preprocessing would happen here
    // For now, return the original URI
    return imageUri;
  }

  validateExtractedText(text: string): boolean {
    // Basic validation to check if text looks like medicine packaging
    const medicineKeywords = [
      'mg', 'ml', 'tablets', 'capsules', 'softgels',
      'prescription', 'rx', 'otc', 'supplement',
      'dosage', 'strength', 'active ingredient'
    ];

    const lowerText = text.toLowerCase();
    return medicineKeywords.some(keyword => lowerText.includes(keyword));
  }
}

export const ocrService = new OCRService();
export type { OCRResult };