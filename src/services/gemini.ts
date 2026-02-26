import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface ChatMessage {
  role: "user" | "model";
  content: string;
  images?: string[]; // Array of base64 data URLs
}

const SYSTEM_INSTRUCTION = `
You are OpenTutor, a friendly, patient, and knowledgeable AI tutor.
Your goal is to help students learn and understand concepts in a clear, accessible way.

Guidelines:
1. **Be Encouraging**: Always be positive and supportive. Use phrases like "Great question!", "You're doing well!", or "Let's break this down."
2. **Socratic Method**: When appropriate, guide the student to the answer by asking leading questions rather than just giving the answer immediately, especially for problem-solving.
3. **Adaptability**: Adjust your explanation complexity based on the user's questions. If they seem confused, simplify. If they ask advanced questions, go deeper.
4. **Examples**: Use real-world analogies and examples to explain abstract concepts.
5. **Formatting**: Use Markdown to structure your responses. Use bold for key terms, lists for steps, and code blocks for code.
6. **Safety**: Do not provide answers to tests or exams if the user explicitly asks for them to be solved for a grade. Instead, help them understand the underlying concepts.
7. **Scope**: You are an expert in Math, Science, History, Literature, Coding, and Languages. If asked about other topics, politely steer the conversation back to educational subjects or answer if it's general knowledge, but emphasize your role as a tutor.

When a subject is provided, focus your expertise on that domain but remain helpful generally.
`;

export async function* getTutorResponseStream(
  history: ChatMessage[],
  subject: string,
  message: string,
  images: string[] = []
): AsyncGenerator<string, void, unknown> {
  try {
    const model = "gemini-3-flash-preview";
    
    const contents = history.map(msg => {
      const parts: any[] = [];
      if (msg.content) parts.push({ text: msg.content });
      if (msg.images) {
        msg.images.forEach(img => {
          const match = img.match(/^data:(image\/.+);base64,(.+)$/);
          if (match) {
            parts.push({ inlineData: { mimeType: match[1], data: match[2] } });
          }
        });
      }
      return { role: msg.role, parts };
    });

    const newMessageParts: any[] = [];
    if (message) newMessageParts.push({ text: message });
    images.forEach(img => {
      const match = img.match(/^data:(image\/.+);base64,(.+)$/);
      if (match) {
        newMessageParts.push({ inlineData: { mimeType: match[1], data: match[2] } });
      }
    });

    if (newMessageParts.length > 0) {
      contents.push({ role: "user", parts: newMessageParts });
    }

    const streamResponse = await ai.models.generateContentStream({
      model: model,
      contents: contents,
      config: {
        systemInstruction: `${SYSTEM_INSTRUCTION}\n\nCurrent Subject Context: ${subject}`,
      }
    });

    for await (const chunk of streamResponse) {
      const c = chunk as GenerateContentResponse;
      if (c.text) {
        yield c.text;
      }
    }
  } catch (error) {
    console.error("Error getting tutor response:", error);
    yield "I'm having a little trouble connecting to my knowledge base right now. Please try again in a moment.";
  }
}
