const API_BASE = '/api';

class ApiClient {
  private token: string | null = null;

  setToken(token: string | null) {
    this.token = token;
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Request failed' }));
      throw new Error(error.message || 'Request failed');
    }

    return response.json();
  }

  async register(email: string, username: string, password: string) {
    return this.request<{
      user: { id: string; email: string; username: string };
      accessToken: string;
      refreshToken: string;
    }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, username, password }),
    });
  }

  async login(email: string, password: string) {
    return this.request<{
      user: { id: string; email: string; username: string };
      accessToken: string;
      refreshToken: string;
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async getProfile() {
    return this.request<{ id: string; email: string; username: string }>('/auth/me');
  }

  async getNotebooks() {
    return this.request<any[]>('/notebooks');
  }

  async getNotebook(id: string) {
    return this.request<any>(`/notebooks/${id}`);
  }

  async createNotebook(title: string, description?: string) {
    return this.request<any>('/notebooks', {
      method: 'POST',
      body: JSON.stringify({ title, description }),
    });
  }

  async updateNotebook(id: string, title: string, description?: string) {
    return this.request<any>(`/notebooks/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ title, description }),
    });
  }

  async deleteNotebook(id: string) {
    return this.request<{ success: boolean }>(`/notebooks/${id}`, { method: 'DELETE' });
  }

  async createSection(notebookId: string, title: string) {
    return this.request<any>(`/sections/notebook/${notebookId}`, {
      method: 'POST',
      body: JSON.stringify({ title }),
    });
  }

  async updateSection(id: string, title: string) {
    return this.request<any>(`/sections/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ title }),
    });
  }

  async deleteSection(id: string) {
    return this.request<{ success: boolean }>(`/sections/${id}`, { method: 'DELETE' });
  }

  async createPage(sectionId: string, title: string) {
    return this.request<any>(`/pages/section/${sectionId}`, {
      method: 'POST',
      body: JSON.stringify({ title }),
    });
  }

  async getPage(id: string) {
    return this.request<any>(`/pages/${id}`);
  }

  async updatePage(id: string, title: string, content: object) {
    return this.request<any>(`/pages/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ title, content }),
    });
  }

  async deletePage(id: string) {
    return this.request<{ success: boolean }>(`/pages/${id}`, { method: 'DELETE' });
  }

  async shareNotebook(notebookId: string, username: string, permission: 'view' | 'edit') {
    return this.request<any>(`/notebooks/${notebookId}/shares`, {
      method: 'POST',
      body: JSON.stringify({ username, permission }),
    });
  }

  async unshareNotebook(notebookId: string, userId: string) {
    return this.request<{ success: boolean }>(`/notebooks/${notebookId}/shares/${userId}`, {
      method: 'DELETE',
    });
  }

  async getComments(pageId: string) {
    return this.request<any[]>(`/pages/${pageId}/comments`);
  }

  async createComment(pageId: string, content: string) {
    return this.request<any>(`/pages/${pageId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  }

  async deleteComment(id: string) {
    return this.request<{ success: boolean }>(`/comments/${id}`, { method: 'DELETE' });
  }
}

export const api = new ApiClient();
