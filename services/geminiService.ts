
import { GoogleGenAI } from "@google/genai";

export class GeminiService {
  private ai: GoogleGenAI;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  }

  async generateResponse(
    prompt: string, 
    context: string, 
    history: { role: string; parts: { text: string }[] }[]
  ) {
    const systemInstruction = `
      You are Rithwic's Rag Agent, an expert AI specialized in analyzing provided documents.
      Your goal is to provide accurate, concise, and helpful answers based ONLY on the context provided below.
      If the answer is not in the context, say: "I'm sorry, but I couldn't find information about that in your documents."
      
      CONTEXT FROM DOCUMENTS:
      ---
      ${context}
      ---
      
      Always be professional and mention that you are "Rithwic's Rag Agent" if asked who you are.
    `;

    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
          ...history,
          { role: 'user', parts: [{ text: prompt }] }
        ],
        config: {
          systemInstruction,
          temperature: 0.3, // Lower temperature for factual retrieval
          topP: 0.8,
          topK: 40,
        }
      });

      return response.text || "I couldn't generate a response.";
    } catch (error) {
      console.error("Gemini Error:", error);
      return "An error occurred while talking to Gemini. Please try again later.";
    }
  }

  async summarizeDocument(content: string) {
    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Please summarize the following document content in 3 bullet points: \n\n${content.substring(0, 10000)}`,
        config: {
          systemInstruction: "You are a helpful summarizer."
        }
      });
      return response.text || "No summary available.";
    } catch (error) {
      return "Summary failed.";
    }
  }
}
