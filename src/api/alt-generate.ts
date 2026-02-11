import { apiRequest } from './client.ts';

export interface AltGenerateRequest {
  image_url: string;
  surrounding_text: string;
  element_html: string;
  page_title: string;
}

export interface AltGenerateResponse {
  alt_text: string;
  is_decorative_suggestion: boolean;
  confidence: number;
  alternatives: string[];
}

export async function generateAltText(req: AltGenerateRequest): Promise<AltGenerateResponse> {
  return apiRequest<AltGenerateResponse>('/extension/alt-generate', {
    method: 'POST',
    body: JSON.stringify(req),
  });
}
