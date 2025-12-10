import { GoogleGenAI, Type, Modality } from "@google/genai";
import { SYSTEM_INSTRUCTION } from '../constants';
import { PrismWord } from '../types';

// Helper to decode Base64 to Uint8Array
function decodeBase64(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

// Helper to process raw PCM data
async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export const playRawAudio = async (base64Audio: string) => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    const audioContext = new AudioContextClass({ sampleRate: 24000 });
    
    const bytes = decodeBase64(base64Audio);
    const audioBuffer = await decodeAudioData(bytes, audioContext);
    
    const source = audioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioContext.destination);
    source.start();
    
    return new Promise((resolve) => {
      source.onended = resolve;
    });
  } catch (e) {
    console.error("Audio playback failed", e);
  }
};

const getEmotionalContext = (hue: number, turbulence: number) => {
    const hueDeg = hue * 360;
    
    let colorMood = "";
    if (hueDeg < 15) colorMood = "Blood Red / Visceral";
    else if (hueDeg < 45) colorMood = "Burnt Orange / Nostalgic";
    else if (hueDeg < 70) colorMood = "Golden Yellow / Radiant";
    else if (hueDeg < 150) colorMood = "Deep Forest Green / Ancient";
    else if (hueDeg < 200) colorMood = "Cyan / Glacial";
    else if (hueDeg < 260) colorMood = "Midnight Blue / Melancholic";
    else if (hueDeg < 300) colorMood = "Violet / Mystical";
    else colorMood = "Magenta / Surreal";

    let intensityMood = "";
    if (turbulence < 0.2) intensityMood = "Static, Silent, Frozen, Delicate";
    else if (turbulence < 0.5) intensityMood = "Flowing, Rhythm, Gentle movement";
    else if (turbulence < 0.8) intensityMood = "Vibrating, Tense, Urgent";
    else intensityMood = "Chaotic, Violent, Exploding, Overwhelming";

    return { colorMood, intensityMood };
}

export const generatePrismWord = async (hue: number, turbulence: number): Promise<PrismWord> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const { colorMood, intensityMood } = getEmotionalContext(hue, turbulence);

  const prompt = `
  INPUT CONTEXT:
  1. Color Atmosphere: ${colorMood}
  2. Emotional Intensity: ${intensityMood}
  
  TASK:
  Find a specific word that exists at the intersection of ${colorMood} and ${intensityMood}.
  The word should feel like it belongs to this visual state.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          word: { type: Type.STRING, description: "The untranslatable word (Native script if applicable)" },
          language: { type: Type.STRING, description: "Language/Origin" },
          pronunciation: { type: Type.STRING, description: "Phonetic guide" },
          definition: { type: Type.STRING, description: "Poetic definition tailored to the mood" },
          visualPrompt: { type: Type.STRING, description: "Abstract art direction based on the mood" }
        },
        required: ["word", "language", "pronunciation", "definition", "visualPrompt"]
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("No text response from Gemini");
  
  return JSON.parse(text) as PrismWord;
};

export const generatePrismImage = async (visualPrompt: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // We enhance the prompt to ensure the style is consistent
  const enhancedPrompt = `${visualPrompt}. Style: Abstract expressionism, cinematic lighting, macro photography detail, ethereal atmosphere, 8k resolution. No text, no words in image.`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        { text: enhancedPrompt }
      ]
    },
    config: {
        imageConfig: {
            aspectRatio: "9:16",
        }
    }
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  
  throw new Error("No image generated");
};

export const generateSpeech = async (text: string, voiceName: string = 'Kore'): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: {
        parts: [{ text }]
      },
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName }
          }
        }
      }
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      console.error("Full TTS Response:", response);
      throw new Error("No audio generated in response");
    }
    
    return base64Audio;
  } catch (error) {
    console.error("TTS Generation Error:", error);
    throw error;
  }
};
