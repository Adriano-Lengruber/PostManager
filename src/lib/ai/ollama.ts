export interface OllamaGenerateRequest {
  model: string;
  prompt: string;
  system?: string;
  stream?: boolean;
}

export interface OllamaGenerateResponse {
  model: string;
  created_at: string;
  response: string;
  done: boolean;
}

const OLLAMA_URL = 'http://127.0.0.1:11434/api/generate';

export async function generateTextWithOllama(
  prompt: string,
  systemPrompt?: string,
  model: string = 'llama3' // fallback to llama3 or mistral
): Promise<string> {
  try {
    const requestBody: OllamaGenerateRequest = {
      model,
      prompt,
      system: systemPrompt,
      stream: false,
    };

    const response = await fetch(OLLAMA_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.statusText}`);
    }

    const data: OllamaGenerateResponse = await response.json();
    return data.response;
  } catch (error) {
    console.error('Error generating text with Ollama:', error);
    throw error;
  }
}
