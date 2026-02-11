import { apiRequest } from './client.ts';

export interface FixSuggestRequest {
  rule_id: string;
  description: string;
  element_html: string;
  element_selector: string;
  page_url: string;
  severity: string;
  wcag_criterion: string;
  brand_context?: {
    primary_color: string;
    secondary_color: string;
  };
}

export interface FixSuggestResponse {
  fix_summary: string;
  before_snippet: string;
  after_snippet: string;
  diy_steps: string[];
  effort_level: 'quick_fix' | 'moderate' | 'significant';
  brand_suggestion?: {
    color: string;
    rationale: string;
  };
}

export async function getFixSuggestion(req: FixSuggestRequest): Promise<FixSuggestResponse> {
  return apiRequest<FixSuggestResponse>('/extension/fix-suggest', {
    method: 'POST',
    body: JSON.stringify(req),
  });
}
