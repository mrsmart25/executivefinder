export interface DecisionMaker {
  name: string;
  title: string;
  email: string;
  linkedin?: string;
}

export interface SearchResult {
  domain: string;
  companyName: string;
  description: string;
  decisionMakers: DecisionMaker[];
  sources: { title: string; uri: string }[];
  status: 'pending' | 'loading' | 'success' | 'error';
  error?: string;
}

export interface SearchResponseSchema {
  companyName: string;
  description: string;
  decisionMakers: {
    name: string;
    title: string;
    email: string; // "Not found" or estimated email
    linkedin: string;
  }[];
}
