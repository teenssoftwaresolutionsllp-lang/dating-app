import { apiRequest } from "./api";

export interface SupportHistoryMessage {
  role: "user" | "assistant";
  content: string;
}

export interface SupportTicket {
  id: string;
  publicTicketId?: string | null;
  category: string;
  subject: string;
  description: string;
  status: "open" | "in_progress" | "resolved" | "closed";
  resolutionNotes?: string | null;
  createdAt: string;
  updatedAt: string;
  closedAt?: string | null;
}

export const supportApi = {
  async sendMessage(message: string): Promise<{ reply: string; sessionId: string }> {
    const res = await apiRequest<any>("/api/v1/support/chat", {
      method: "POST",
      body: JSON.stringify({ message }),
    });
    const payload = res?.data ?? res;
    if (!payload || typeof payload.reply !== "string") {
      throw new Error("Invalid response from support service.");
    }
    return payload;
  },

  async getHistory(): Promise<{
    sessionId: string;
    history: SupportHistoryMessage[];
    accountVerified: boolean;
  }> {
    const res = await apiRequest<any>("/api/v1/support/history", {
      method: "GET",
    });
    const payload = res?.data ?? res;
    return {
      sessionId: payload?.sessionId ?? "",
      history: Array.isArray(payload?.history) ? payload.history : [],
      accountVerified: Boolean(payload?.accountVerified),
    };
  },

  async endChat(): Promise<{ status: string; sessionId: string }> {
    const res = await apiRequest<any>("/api/v1/support/end-chat", {
      method: "POST",
    });
    return res?.data ?? res;
  },

  async getTickets(): Promise<{ active: SupportTicket[]; history: SupportTicket[] }> {
    const res = await apiRequest<any>("/api/v1/support/tickets", {
      method: "GET",
    });
    const payload = res?.data ?? res;
    return {
      active: Array.isArray(payload?.active) ? payload.active : [],
      history: Array.isArray(payload?.history) ? payload.history : [],
    };
  },

  async updateTicketStatus(
    ticketId: string,
    status: "open" | "in_progress" | "resolved" | "closed",
    resolutionNotes?: string,
  ): Promise<SupportTicket> {
    const res = await apiRequest<any>(`/api/v1/support/tickets/${ticketId}`, {
      method: "PATCH",
      body: JSON.stringify({ status, resolutionNotes }),
    });
    return res?.data ?? res;
  },
};
