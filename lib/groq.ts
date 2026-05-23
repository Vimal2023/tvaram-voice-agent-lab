import Groq from "groq-sdk";

/**
 * Lazy Groq client initialization
 * Client is created only when first accessed
 */
let groqClientInstance: Groq | null = null;

function initializeGroqClient(): Groq {
  if (!groqClientInstance) {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      throw new Error(
        "GROQ_API_KEY environment variable is not set. Please set it in .env.local or .env",
      );
    }
    groqClientInstance = new Groq({ apiKey });
  }
  return groqClientInstance;
}

export function getGroqClient(): Groq {
  return initializeGroqClient();
}

/**
 * Groq API configuration
 */
export const GROQ_CONFIG = {
  model: "llama-3.1-8b-instant",
  maxTokens: 1024,
  temperature: 0.7,
};

/**
 * Interface for streaming response
 */
export interface StreamChunk {
  content: string;
  timestamp: number;
}

/**
 * Call Groq API with streaming
 * Returns an async iterator of text chunks
 */
export async function* streamGroqResponse(
  systemPrompt: string,
  userMessage: string,
): AsyncGenerator<string, void, unknown> {
  try {
    const groqClient = getGroqClient();
    const stream = await groqClient.chat.completions.create({
      model: GROQ_CONFIG.model,
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        {
          role: "user",
          content: userMessage,
        },
      ],
      max_tokens: GROQ_CONFIG.maxTokens,
      temperature: GROQ_CONFIG.temperature,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        yield content;
      }
    }
  } catch (error) {
    throw new Error(
      `Groq API error: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
}

/**
 * Interface for message context
 */
export interface MessageContext {
  agentId: string;
  sessionId: string;
  userMessage: string;
  systemPrompt: string;
}

/**
 * Helper to calculate elapsed time in milliseconds
 */
export function getElapsedMs(startTime: number): number {
  return Math.round(performance.now() - startTime);
}
