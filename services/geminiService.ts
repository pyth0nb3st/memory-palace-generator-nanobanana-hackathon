import { GoogleGenAI } from "@google/genai";
import type { Idea } from '../types';

if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const model = 'gemini-2.5-flash';
const imageModel = 'imagen-4.0-generate-001';

/**
 * Step 1: Generate ideas and symbolic objects from user content.
 */
export const generateIdeas = async (content: string): Promise<string> => {
  const prompt = `
You are a dual-mode MEMORY-PALACE generator (reasoning + image).

TASK:
1. Read the CONTENT between triple carets.
2. Identify 5–10 of the most recall-worthy IDEAS (facts, concepts, emotions, numbers …).
3. For each IDEA pick one highly visual, instantly evocative SYMBOLIC OBJECT.
4. Output ONLY a Markdown table with columns IDEA ｜ OBJECT ｜ one-line rationale.

Do NOT add any commentary or explanation outside the markdown table.

CONTENT:
\`\`\`
${content}
\`\`\`
`;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Error generating ideas:", error);
    throw new Error("Failed to generate ideas from the text. Please check the console for details.");
  }
};

/**
 * Step 2: Generate a detailed image prompt from the ideas table.
 */
export const generateImagePrompt = async (ideasMarkdown: string): Promise<string> => {
  const prompt = `
You are a dual-mode MEMORY-PALACE generator (reasoning + image).

TASK:
1. Read the provided Markdown table (SECTION A).
2. Generate a single "/imagine" prompt (SECTION B) that begins exactly with "A vast, atmospheric MEMORY-PALACE (vaulted gallery or other fitting space)."
3. Then list each OBJECT from the table on its own line in vivid description.
4. Finish the prompt with "No text anywhere. Volumetric god-rays, rich textures, cinematic realism, 4K detail, --ar 1:1"
5. Output ONLY the generated prompt string.

Do NOT add any commentary, explanation, or markdown formatting like \`\`\`.

SECTION A:
${ideasMarkdown}
`;
  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
    });
    return response.text.replace('/imagine prompt: ', '').replace('/imagine ', '').trim();
  } catch (error) {
    console.error("Error generating image prompt:", error);
    throw new Error("Failed to generate the image prompt. Please check the console for details.");
  }
};


/**
 * Step 3: Generate an image from the prompt.
 */
export const generatePalaceImage = async (imagePrompt: string): Promise<string> => {
    const cleanPrompt = imagePrompt.replace('/imagine prompt: ', '').replace('/imagine ', '').trim();
    try {
        const response = await ai.models.generateImages({
            model: imageModel,
            prompt: cleanPrompt,
            config: {
                numberOfImages: 1,
                outputMimeType: 'image/jpeg',
                aspectRatio: '1:1',
            },
        });
        
        if (response.generatedImages && response.generatedImages.length > 0) {
            const base64ImageBytes: string = response.generatedImages[0].image.imageBytes;
            return `data:image/jpeg;base64,${base64ImageBytes}`;
        } else {
            throw new Error("No image was generated.");
        }
    } catch (error) {
        console.error("Error generating image:", error);
        throw new Error("Failed to generate the Memory Palace image. The model may have content safety restrictions. Please check the console for details.");
    }
};

/**
 * Step 4: Generate a walkthrough narrative for the memory palace.
 */
export const generateWalkthrough = async (ideasMarkdown: string, imagePrompt: string): Promise<string> => {
    const prompt = `
You are a master mnemonist and guide. Your task is to create a memorable narrative walkthrough of a Memory Palace.

TASK:
1. Read the list of IDEAS and their corresponding SYMBOLIC OBJECTS in the provided Markdown table (SECTION A).
2. Read the description of the Memory Palace you've already visualized (SECTION B).
3. Write a short, engaging story that guides a person through this palace.
4. In the story, describe encountering each SYMBOLIC OBJECT in a specific location within the palace.
5. As each object is encountered, explicitly state the IDEA it represents to reinforce the memory link.
6. The tone should be descriptive, slightly mysterious, and focused on cementing the memories.
7. Output ONLY the narrative text. Do not add any commentary, titles, or markdown formatting.

SECTION A (Ideas & Objects):
---
${ideasMarkdown}
---

SECTION B (Palace Description):
---
${imagePrompt}
---

WALKTHROUGH NARRATIVE:
`;
    try {
        const response = await ai.models.generateContent({
            model: model,
            contents: prompt,
        });
        return response.text;
    } catch (error) {
        console.error("Error generating walkthrough:", error);
        throw new Error("Failed to generate the walkthrough. Please check the console for details.");
    }
};


/**
 * Answers a question about a given context.
 */
export const askQuestionAboutText = async (context: string, question: string): Promise<string> => {
    const prompt = `
You are a helpful AI assistant.
Your task is to answer the user's QUESTION about the provided TEXT. The TEXT is the subject of the question.
Use your general knowledge to provide a comprehensive answer, especially for tasks like defining a concept, explaining something in more detail, or translating the text.

TEXT:
---
${context}
---

QUESTION: ${question}

ANSWER:
`;
    try {
        const response = await ai.models.generateContent({
            model: model,
            contents: prompt,
        });
        return response.text;
    } catch (error) {
        console.error("Error asking question:", error);
        throw new Error("Failed to get an answer. Please check the console for details.");
    }
};