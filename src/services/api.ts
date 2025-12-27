import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface TicketMessage {
  sender: 'customer' | 'support';
  message: string;
  timestamp: string;
}

export interface Ticket {
  id: number;
  created_at: string;
  customer_id: string;
  priority: 'low' | 'medium' | 'high';
  status: 'open' | 'resolved';
  summary: string;
  conversation: TicketMessage[];
}

export interface ProcessTicketsResponse {
  success: boolean;
  summary: string;
  ticket_count: number;
  method_used: string;
  available_methods: string[];
}

export interface AnalysisMethodsResponse {
  success: boolean;
  methods: string[];
  default_method: string;
}

export const apiService = {
  async healthCheck() {
    const response = await api.get('/health');
    return response.data;
  },

  async getAnalysisMethods(): Promise<AnalysisMethodsResponse> {
    const response = await api.get('/analysis-methods');
    return response.data;
  },

  async processTickets(tickets: Ticket[], method?: string): Promise<ProcessTicketsResponse> {
    const payload: { tickets: Ticket[]; method?: string } = { tickets };
    if (method) {
      payload.method = method;
    }
    const response = await api.post('/process-tickets', payload);
    return response.data;
  },
};

export default apiService;