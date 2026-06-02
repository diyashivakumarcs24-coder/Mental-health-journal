// BloomApp/src/services/gemini.ts
// Gemini API integration ported from web app

import { GoogleGenerativeAI } from '@google/generative-ai';
import type { BotMessage } from '../types';

// Read API key from Expo env (set EXPO_PUBLIC_GEMINI_API_KEY in .env)
const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '';
const MODEL_NAME = 'gemini-2.0-flash';

function getAI(): GoogleGenerativeAI {
  return new GoogleGenerativeAI(API_KEY);
}

// ─── Chatbot Response ─────────────────────────────────────────────────────────

/**
 * Sends the conversation history to Gemini and returns the assistant reply.
 * @param messages Full conversation history (includes the latest user message)
 * @param userBio  Optional user bio/goals for personalised context
 */
export async function getChatbotResponse(
  messages: BotMessage[],
  userBio?: string,
): Promise<string> {
  if (!API_KEY) return "Bloom AI is not configured. Please add your Gemini API key.";

  try {
    const ai = getAI();
    const model = ai.getGenerativeModel({
      model: MODEL_NAME,
      systemInstruction: `You are Bloom, a warm and empathetic AI mental health companion for students.
${userBio ? `The user's bio/goals: ${userBio}.` : ''}
Your role:
- Provide emotional support and active listening
- Suggest evidence-based coping strategies (breathing exercises, journaling, mindfulness)
- Be encouraging and non-judgmental
- If someone seems in crisis, gently suggest professional help and helplines
- Keep responses concise, warm, and conversational
- Use emojis sparingly but warmly
Never diagnose or prescribe. Always encourage professional help for serious concerns.`,
    });

    // Build history (all messages except the last, which is the new user message)
    const history = messages.slice(0, -1).map(m => ({
      role: m.role,
      parts: [{ text: m.text }],
    }));

    const chat = model.startChat({ history });
    const lastMessage = messages[messages.length - 1].text;
    const result = await chat.sendMessage(lastMessage);
    return result.response.text() || "I'm here for you. 💚";
  } catch (error) {
    console.error('[Bloom] Chatbot error:', error);
    return "I'm here to listen. Could you tell me more about how you're feeling?";
  }
}

// ─── Crisis Check ─────────────────────────────────────────────────────────────

export interface CrisisResult {
  isCrisis: boolean;
  urgency: 'high' | 'medium' | 'low';
  recommendedAction: string;
}

/**
 * Analyses text for crisis indicators using Gemini.
 * Returns a safe fallback object on error.
 */
export async function checkCrisis(text: string): Promise<CrisisResult> {
  if (!API_KEY) return { isCrisis: false, urgency: 'low', recommendedAction: '' };

  const prompt = `Analyze the following text for crisis indicators (suicidal ideation, self-harm, extreme hopelessness).
Text: "${text}"

Return ONLY a valid JSON object (no markdown, no code fences) with:
- isCrisis: boolean
- urgency: "high" | "medium" | "low"
- recommendedAction: string (brief advice or helpline mention)`;

  try {
    const ai = getAI();
    const model = ai.getGenerativeModel({ model: MODEL_NAME });
    const result = await model.generateContent(prompt);
    const raw = result.response.text().trim();
    // Strip any accidental markdown code fences
    const json = raw.replace(/^```json?\n?/, '').replace(/\n?```$/, '');
    return JSON.parse(json) as CrisisResult;
  } catch (error) {
    console.error('[Bloom] Crisis check error:', error);
    return { isCrisis: false, urgency: 'low', recommendedAction: '' };
  }
}
