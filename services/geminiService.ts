interface GeminiResponse {
  candidates: Array<{
    content: {
      parts: Array<{
        text: string;
      }>;
    };
  }>;
}

interface DrugInfo {
  name: string;
  activeIngredient: string;
  manufacturer: string;
  dosage: string;
  uses: string;
  warnings: string;
  sideEffects: string;
  interactions: string[];
  category: 'prescription' | 'otc' | 'supplement';
}

class GeminiService {
  private apiKey: string;
  private baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent';

  constructor() {
    this.apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
    if (!this.apiKey) {
      throw new Error('Gemini API key not found in environment variables');
    }
  }

  private async makeRequest(prompt: string): Promise<string> {
    try {
      const response = await fetch(`${this.baseUrl}?key=${this.apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: prompt
            }]
          }],
          generationConfig: {
            temperature: 0.3,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 1024,
          },
          safetySettings: [
            {
              category: "HARM_CATEGORY_HARASSMENT",
              threshold: "BLOCK_MEDIUM_AND_ABOVE"
            },
            {
              category: "HARM_CATEGORY_HATE_SPEECH",
              threshold: "BLOCK_MEDIUM_AND_ABOVE"
            },
            {
              category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
              threshold: "BLOCK_MEDIUM_AND_ABOVE"
            },
            {
              category: "HARM_CATEGORY_DANGEROUS_CONTENT",
              threshold: "BLOCK_MEDIUM_AND_ABOVE"
            }
          ]
        }),
      });

      if (!response.ok) {
        throw new Error(`Gemini API error: ${response.status} ${response.statusText}`);
      }

      const data: GeminiResponse = await response.json();
      
      if (!data.candidates || data.candidates.length === 0) {
        throw new Error('No response from Gemini API');
      }

      return data.candidates[0].content.parts[0].text;
    } catch (error) {
      console.error('Gemini API request failed:', error);
      throw error;
    }
  }

  async identifyDrugFromText(extractedText: string): Promise<DrugInfo | null> {
    const prompt = `
You are a pharmaceutical expert AI. Analyze the following text extracted from medicine packaging and identify the drug information. The text might be incomplete or contain OCR errors.

Extracted text: "${extractedText}"

Please provide the drug information in the following JSON format. If you cannot identify a specific drug, return null:

{
  "name": "Full drug name with strength",
  "activeIngredient": "Active ingredient name",
  "manufacturer": "Manufacturer name if identifiable",
  "dosage": "Dosage form and strength",
  "uses": "Primary medical uses",
  "warnings": "Important warnings and contraindications",
  "sideEffects": "Common side effects",
  "interactions": ["List of common drug interactions"],
  "category": "prescription" | "otc" | "supplement"
}

Only respond with valid JSON or null if no drug can be identified. Do not include any explanatory text.
`;

    try {
      const response = await this.makeRequest(prompt);
      
      // Clean the response to extract JSON
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        return null;
      }

      const drugInfo = JSON.parse(jsonMatch[0]);
      return drugInfo;
    } catch (error) {
      console.error('Error identifying drug:', error);
      return null;
    }
  }

  async getAssistantResponse(userMessage: string, context?: string): Promise<string> {
    const systemPrompt = `
You are an AI Pharmaceutical Assistant for AR Pharma Lens+. You provide helpful, accurate information about medications, drug interactions, side effects, and general health guidance.

IMPORTANT GUIDELINES:
- Always emphasize that users should consult healthcare professionals for medical advice
- Provide general information about medications but avoid specific medical recommendations
- Be helpful but cautious about drug interactions and side effects
- If asked about serious symptoms, recommend seeking immediate medical attention
- Keep responses concise and easy to understand
- Use emojis sparingly and appropriately

${context ? `Context: ${context}` : ''}

User question: "${userMessage}"

Provide a helpful, informative response:
`;

    try {
      const response = await this.makeRequest(systemPrompt);
      return response.trim();
    } catch (error) {
      console.error('Error getting assistant response:', error);
      return "I'm sorry, I'm having trouble processing your request right now. Please try again later or consult with a healthcare professional for medical advice.";
    }
  }

  async analyzeDrugInteractions(medications: string[]): Promise<string> {
    if (medications.length < 2) {
      return "Please provide at least two medications to check for interactions.";
    }

    const prompt = `
As a pharmaceutical expert, analyze potential drug interactions between these medications:

Medications: ${medications.join(', ')}

Provide a comprehensive analysis including:
1. Potential interactions (if any)
2. Severity level (Minor, Moderate, Major)
3. Clinical significance
4. Recommendations

Keep the response informative but accessible to general users. Always recommend consulting healthcare professionals.
`;

    try {
      const response = await this.makeRequest(prompt);
      return response.trim();
    } catch (error) {
      console.error('Error analyzing drug interactions:', error);
      return "I'm unable to analyze drug interactions right now. Please consult with a pharmacist or healthcare provider for interaction checking.";
    }
  }

  async getSideEffectInfo(medicationName: string, symptoms: string): Promise<string> {
    const prompt = `
A user is taking "${medicationName}" and experiencing these symptoms: "${symptoms}"

As a pharmaceutical AI assistant:
1. Assess if these could be related to the medication
2. Indicate severity level
3. Provide appropriate recommendations
4. Always emphasize when to seek medical attention

Be helpful but cautious. Always recommend consulting healthcare professionals for concerning symptoms.
`;

    try {
      const response = await this.makeRequest(prompt);
      return response.trim();
    } catch (error) {
      console.error('Error getting side effect info:', error);
      return "I'm unable to analyze side effects right now. If you're experiencing concerning symptoms, please contact your healthcare provider immediately.";
    }
  }

  async getDosageGuidance(medicationName: string, patientInfo?: string): Promise<string> {
    const prompt = `
Provide general dosage information for "${medicationName}".

${patientInfo ? `Patient context: ${patientInfo}` : ''}

Include:
1. Standard dosing ranges
2. Important timing considerations
3. Food interactions
4. Special populations considerations

IMPORTANT: Emphasize that this is general information only and actual dosing should always be determined by healthcare professionals.
`;

    try {
      const response = await this.makeRequest(prompt);
      return response.trim();
    } catch (error) {
      console.error('Error getting dosage guidance:', error);
      return "I'm unable to provide dosage information right now. Please consult your healthcare provider or pharmacist for proper dosing guidance.";
    }
  }
}

export const geminiService = new GeminiService();
export type { DrugInfo };