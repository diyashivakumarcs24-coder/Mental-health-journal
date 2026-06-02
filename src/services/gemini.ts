import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY });

export async function checkCrisis(text: string) {
  const model = "gemini-2.0-flash";
  const prompt = `Analyze the following text for crisis indicators (suicidal ideation, self-harm, extreme hopelessness). 
  Text: "${text}"
  
  Return a JSON object with:
  - isCrisis: boolean
  - urgency: "high" | "medium" | "low"
  - recommendedAction: string (brief advice or helpline mention)`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isCrisis: { type: Type.BOOLEAN },
            urgency: { type: Type.STRING, enum: ["high", "medium", "low"] },
            recommendedAction: { type: Type.STRING }
          },
          required: ["isCrisis", "urgency", "recommendedAction"]
        }
      }
    });
    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("Gemini Crisis Check Error:", error);
    return { isCrisis: false, urgency: "low", recommendedAction: "" };
  }
}

export async function getDailyCheckInQuestion(moodHistory: any[], schedule: any[]) {
  const model = "gemini-2.0-flash";
  const prompt = `You are a considerate and understanding friend for a student. 
  Based on their mood history and upcoming schedule (exams, deadlines), ask a light-hearted, supportive daily check-in question.
  Keep it easy to open up to.
  
  Mood History: ${JSON.stringify(moodHistory)}
  Schedule: ${JSON.stringify(schedule)}
  
  Return only the question text.`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: "Act as a kind, supportive peer friend. Use casual but respectful language."
      }
    });
    return response.text || "Hey! How are you feeling today?";
  } catch (error) {
    return "How's your day going, friend?";
  }
}

export async function getSupportResponse(message: string, category: string) {
  const model = "gemini-2.0-flash";
  const prompt = `You are a supportive peer in a student community. 
  Category: ${category}
  Message: ${message}
  
  Provide a warm, empathetic response. If it's medical or crisis-related, provide gentle support and remind them of professional help.`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: "You are a supportive, empathetic student peer. Do not give medical diagnosis, but offer emotional support and encourage professional help if needed."
      }
    });
    return response.text || "I'm here for you. That sounds really tough.";
  } catch (error) {
    return "I'm here to listen. Tell me more.";
  }
}

export async function getChatbotResponse(
  messages: { role: 'user' | 'model'; text: string }[],
  userMood?: string
) {
  const model = "gemini-2.0-flash";
  const history = messages.slice(0, -1).map(m => ({
    role: m.role,
    parts: [{ text: m.text }]
  }));
  const lastMessage = messages[messages.length - 1].text;

  try {
    const chat = ai.chats.create({
      model,
      history,
      config: {
        systemInstruction: `You are Bloom, a warm and empathetic AI mental health companion for students. 
        ${userMood ? `The user's current mood is: ${userMood}.` : ''}
        Your role:
        - Provide emotional support and active listening
        - Suggest evidence-based coping strategies (breathing exercises, journaling, mindfulness)
        - Be encouraging and non-judgmental
        - If someone seems in crisis, gently suggest professional help and helplines
        - Keep responses concise, warm, and conversational
        - Use emojis sparingly but warmly
        Never diagnose or prescribe. Always encourage professional help for serious concerns.`
      }
    });
    const response = await chat.sendMessage({ message: lastMessage });
    return response.text || "I'm here for you. 💚";
  } catch (error) {
    console.error("Chatbot error:", error);
    return "I'm here to listen. Could you tell me more about how you're feeling?";
  }
}
