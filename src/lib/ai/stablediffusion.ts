export interface StableDiffusionRequest {
  prompt: string;
  negative_prompt?: string;
  steps?: number;
  width?: number;
  height?: number;
  cfg_scale?: number;
}

export interface StableDiffusionResponse {
  images: string[]; // Base64 encoded images
  parameters: object;
  info: string;
}

const SD_URL = 'http://127.0.0.1:7860/sdapi/v1/txt2img';

export async function generateImageWithSD(
  prompt: string,
  negativePrompt: string = 'ugly, duplicate, morbid, mutilated, out of frame, extra fingers, mutated hands, poorly drawn hands, poorly drawn face, mutation, deformed, blurry, bad anatomy, bad proportions, extra limbs, cloned face, disfigured, gross proportions',
  width: number = 1024,
  height: number = 1024
): Promise<string> {
  try {
    const requestBody: StableDiffusionRequest = {
      prompt,
      negative_prompt: negativePrompt,
      steps: 20,
      width,
      height,
      cfg_scale: 7,
    };

    const response = await fetch(SD_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      throw new Error(`Stable Diffusion API error: ${response.statusText}`);
    }

    const data: StableDiffusionResponse = await response.json();
    
    // Returns the first generated image as base64 data URI
    if (data.images && data.images.length > 0) {
      return `data:image/png;base64,${data.images[0]}`;
    }
    
    throw new Error('No image generated');
  } catch (error) {
    console.error('Error generating image with Stable Diffusion:', error);
    throw error;
  }
}
