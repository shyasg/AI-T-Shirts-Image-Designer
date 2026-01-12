
import { GoogleGenAI } from "@google/genai";

export class GeminiService {
  private getClient() {
    return new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  /**
   * Generates a high-fidelity visual description for bulk synthesis.
   */
  async generateCreativePrompt(userSubject: string, styleName: string, bgColor: string): Promise<string> {
    const ai = this.getClient();
    const systemInstruction = `World-class apparel graphic designer. Transform subjects into professional-grade T-shirt design prompts. 
    Focus on composition, material textures, and centered aesthetics. Max 35 words. Output ONLY prompt text.`;

    const userPrompt = `Subject: ${userSubject || 'Concept'} Style: ${styleName} Background: ${bgColor}`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: userPrompt,
        config: {
          systemInstruction,
          temperature: 0.85,
        }
      });
      return response.text || userSubject;
    } catch (error) {
      console.error("Architect Fault:", error);
      return userSubject;
    }
  }

  /**
   * Synthesis engine for mass-artifact generation.
   */
  async generateDesign(userPrompt: string, styleSuffix: string = '', bgColor: string = 'transparent', attempt: number = 0): Promise<string> {
    const ai = this.getClient();
    
    let bgInstruction = bgColor === 'transparent' 
      ? 'STRICTLY ISOLATED ON SOLID WHITE #FFFFFF. NO SHADOWS. NO NOISE. CENTERED OBJECT.' 
      : `SOLID ${bgColor.toUpperCase()} FLAT BACKGROUND.`;

    const finalPrompt = `Professional Merch Graphic: ${userPrompt}. ${styleSuffix}. ${bgInstruction}. Ultra-clean, high-contrast, professional print file style, 4k.`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ text: finalPrompt }] },
        config: { imageConfig: { aspectRatio: "1:1" } }
      });

      const parts = response.candidates?.[0]?.content?.parts;
      if (!parts) throw new Error("Synthesis node unavailable.");
      
      for (const part of parts) {
        if (part.inlineData?.data) {
          return `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
        }
      }
      throw new Error("No data returned from synthesis node.");
    } catch (error: any) {
      // Robust retry logic for high-concurrency environments
      if (attempt < 3 && (error?.message?.includes('429') || error?.message?.includes('503'))) {
        const backoff = Math.pow(2, attempt) * 1500;
        await new Promise(r => setTimeout(r, backoff));
        return this.generateDesign(userPrompt, styleSuffix, bgColor, attempt + 1);
      }
      throw error;
    }
  }
}

export const geminiService = new GeminiService();
