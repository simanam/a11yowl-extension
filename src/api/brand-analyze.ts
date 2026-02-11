import { apiRequest } from './client.ts';

export interface BrandAnalyzeRequest {
  brand_kit: {
    primary_color: string;
    secondary_color: string;
    accent_color?: string;
    background_color?: string;
    text_color?: string;
  };
  page_colors: Array<{
    foreground: string;
    background: string;
    selector: string;
  }>;
}

export interface BrandSuggestion {
  original_foreground: string;
  original_background: string;
  suggested_foreground: string;
  suggested_background: string;
  ratio: number;
  rationale: string;
}

export interface BrandAnalyzeResponse {
  suggestions: BrandSuggestion[];
}

export async function analyzeBrand(req: BrandAnalyzeRequest): Promise<BrandAnalyzeResponse> {
  return apiRequest<BrandAnalyzeResponse>('/extension/brand-analyze', {
    method: 'POST',
    body: JSON.stringify(req),
  });
}
