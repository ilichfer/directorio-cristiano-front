import api from './api';

export interface OptimizeRequest {
  name: string;
  category: string;
  rawDescription: string;
  coreValues?: string[];
  bibleAspiration?: string;
}

export interface OptimizeResponse {
  optimizedDescription: string;
  recommendedSlogan: string;
  generatedTags: string[];
  biblicalConnectionQuote: string;
}

export const geminiService = {
  async optimize(request: OptimizeRequest): Promise<OptimizeResponse> {
    const { data } = await api.post('/gemini/optimize', request);
    return data;
  },
};
