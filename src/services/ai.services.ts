import { httpClient } from "@/lib/axios/httpClient";

type ChatHistory = { role: "user" | "model"; parts: { text: string }[] };

const extractText = (response: any) => {
  let text = "";
  if (typeof response === "string") text = response;
  else if (response?.data?.data) text = response.data.data;
  else if (response?.data) text = response.data;
  else if (response?.reply) text = response.reply;
  if (!text && typeof response === "object") text = JSON.stringify(response);
  return text || "I received a blank response.";
};

export const aiService = {
  // Private/authenticated flow
  askTutor: async (
    message: string,
    history: ChatHistory[] = [],
    courseId?: string,
  ) => {
    try {
      const response = await httpClient.post("/api/v1/ai/ask", {
        message,
        history,
        courseId: courseId ?? null,
      });
      return extractText(response);
    } catch (error) {
      console.error("AI Tutor Error:", error);
      return "I'm sorry, my connection to the AiMS Nation servers was interrupted. Please try again.";
    }
  },

  // Public read-only flow (metadata only)
  askTutorPublic: async (message: string) => {
    try {
      const response = await httpClient.post("/api/v1/ai/public-ask", {
        message,
      
      });
      return extractText(response);
    } catch (error) {
      console.error("Public AI Tutor Error:", error);
      return "I can share only basic course info right now. Please try again.";
    }
  },
};
