import { GoogleGenAI, Type } from "@google/genai";

const apiKey = process.env.API_KEY;

const getAiClient = () => {
  if (!apiKey) {
    throw new Error("API Key is missing. Please check your environment configuration.");
  }
  return new GoogleGenAI({ apiKey });
};

const MODEL_ID = 'gemini-2.5-flash';

/**
 * Step 1: Transcribe the media file.
 * This is the heavy lifting operation that handles the file data.
 */
export const transcribeFile = async (
  base64Data: string,
  mimeType: string
): Promise<string> => {
  const ai = getAiClient();

  const systemInstruction = `
    You are a professional transcriber. 
    Your ONLY task is to provide a highly accurate, verbatim transcription of the audio or video provided.
    - Label different speakers if you can identify them (e.g., Speaker 1, Speaker 2).
    - Do not provide summaries, intros, or outros. Just the transcript.
    - If there is no speech, state "[No speech detected]".
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_ID,
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64Data } },
          { text: "Generate a full transcript of this file." }
        ]
      },
      config: {
        systemInstruction,
        temperature: 0.2, // Low temperature for accuracy
      }
    });

    return response.text || "[Error: No transcript generated]";
  } catch (error: any) {
    console.error("Transcription Error:", error);
    throw new Error(error.message || "Failed to transcribe media.");
  }
};

/**
 * Step 2: Chat with the transcript.
 * This operation is fast as it deals with text-only context.
 */
export const analyzeTranscript = async (
  transcript: string,
  userPrompt: string
): Promise<string> => {
  const ai = getAiClient();

  const systemInstruction = `
    You are an intelligent analyst assistant. 
    You have been provided with a transcript of a media file.
    Answer the user's questions based strictly on the context of this transcript.
    - Use Markdown formatting (bolding, lists, headers) to make the output easy to read.
    - Be concise and direct.
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_ID,
      contents: {
        parts: [
          { text: `TRANSCRIPT CONTEXT:\n${transcript}\n\nUSER PROMPT:\n${userPrompt}` }
        ]
      },
      config: {
        systemInstruction,
        temperature: 0.5,
      }
    });

    return response.text || "Could not generate analysis.";
  } catch (error: any) {
    console.error("Analysis Error:", error);
    throw new Error(error.message || "Failed to analyze transcript.");
  }
};
