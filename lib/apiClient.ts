/**
 * API Client for communicating with the backend using Axios
 */

import axios, { AxiosInstance, AxiosError, AxiosRequestConfig } from 'axios';

/**
 * Get the API base URL, handling localhost vs remote access
 * When accessing from a mobile device via IP, use the same host for the API
 */
function getApiBaseUrl(): string {
  // Always prioritize NEXT_PUBLIC_API_BASE_URL if it's set (both client and server side)
  if (process.env.NEXT_PUBLIC_API_BASE_URL) {
    return process.env.NEXT_PUBLIC_API_BASE_URL;
  }

  // Client-side: detect if we're accessing via IP and use same host for API
  // This is a fallback when NEXT_PUBLIC_API_BASE_URL is not set
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    const protocol = window.location.protocol;

    // If accessing via IP (not localhost), use same IP for API
    if (hostname !== 'localhost' && hostname !== '127.0.0.1' && /^\d+\.\d+\.\d+\.\d+$/.test(hostname)) {
      // Always use http:// for IP addresses (not https://)
      const apiUrl = `http://${hostname}:8001`;
      return apiUrl;
    }

    // If accessing via localhost, use localhost API
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return 'http://localhost:8001';
    }

    // For orkestrai.com.br domain, use the api subdomain
    if (hostname.includes('orkestrai.com.br')) {
      return `${protocol}//api.orkestrai.com.br`;
    }

    // For other hostnames (e.g., domain names), try to use same host with API port
    const apiProtocol = protocol === 'https:' ? 'https:' : 'http:';
    const apiUrl = `${apiProtocol}//${hostname}:8001`;
    return apiUrl;
  }

  // Server-side fallback: use localhost
  return 'http://localhost:8001';
}

export interface ApiError {
  detail?: string | Array<{ loc: string[]; msg: string; type: string }>;
  message?: string;
}

class ApiClient {
  private axiosInstance: AxiosInstance;

  constructor() {
    const baseURL = getApiBaseUrl();

    this.axiosInstance = axios.create({
      baseURL,
      timeout: 60000, // 60 seconds timeout (increased for mobile/Safari)
      headers: {
        'Content-Type': 'application/json',
      },
      withCredentials: false, // Don't send cookies (we use Authorization header)
      // Add retry configuration for network errors (handled manually in interceptors)
      validateStatus: (status) => status >= 200 && status < 300, // Only 2xx are valid, throw on 4xx and 5xx
    });

    // Request interceptor - add auth token
    this.axiosInstance.interceptors.request.use(
      (config) => {
        const token = this.getToken();
        if (token && !config.headers.Authorization) {
          // Only add Authorization if not already set (to preserve custom tokens)
          config.headers.Authorization = `Bearer ${token}`;
        }

        // Remove Content-Type header if data is FormData
        // Browser will set it automatically with proper boundary
        if (config.data instanceof FormData) {
          delete config.headers['Content-Type'];
        }

        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor - handle errors
    this.axiosInstance.interceptors.response.use(
      (response) => response,
      (error: AxiosError<ApiError>) => {
        if (error.response) {
          // Server responded with error status
          const errorData = error.response.data;

          // Handle validation errors (array of errors)
          if (errorData?.detail && Array.isArray(errorData.detail)) {
            const messages = errorData.detail.map((err) => err.msg).join(', ');
            throw new Error(messages);
          }

          // Handle string detail
          if (typeof errorData?.detail === 'string') {
            throw new Error(errorData.detail);
          }

          // Handle message field
          if (errorData?.message) {
            throw new Error(errorData.message);
          }

          // Fallback error message
          throw new Error(`Request failed with status ${error.response.status}`);
        } else if (error.request) {
          // Request was made but no response received (network error)
          const baseURL = getApiBaseUrl();


          // Provide more helpful error message based on error code
          let errorMessage = 'Network error: Unable to reach the server. Please check your connection.';

          const errorCode = error.code || '';
          const errorMsg = error.message || '';

          if (errorCode === 'ECONNABORTED' || errorMsg.includes('timeout') || errorMsg.includes('Timeout')) {
            errorMessage = 'Request timeout: The server took too long to respond. Please try again.';
          } else if (errorCode === 'ERR_NETWORK' || errorMsg.includes('Network Error') || errorMsg.includes('Failed to fetch') || errorMsg.includes('NetworkError')) {
            errorMessage = `Network error: Cannot connect to ${baseURL}. Please check if the server is running and accessible.`;
          } else if (errorCode === 'ERR_INTERNET_DISCONNECTED') {
            errorMessage = 'No internet connection. Please check your network settings.';
          } else if (errorMsg.includes('CORS') || errorMsg.includes('CORS policy')) {
            errorMessage = `CORS error: The server at ${baseURL} is not allowing requests from this origin. Please check CORS configuration.`;
          } else if (errorMsg) {
            errorMessage = `Network error: ${errorMsg}`;
          }

          throw new Error(errorMessage);
        } else {
          // Something else happened
          throw new Error(error.message || 'An unexpected error occurred');
        }
      }
    );
  }

  /**
   * Get authentication token from storage
   */
  private getToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('auth_token');
    }
    return null;
  }

  /**
   * Set authentication token in storage
   */
  setToken(token: string): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem('auth_token', token);
    // Dispatch custom event to notify components that token is now available
    window.dispatchEvent(new CustomEvent('tokenSet', { detail: { token } }));
  }

  /**
   * Remove authentication token from storage
   */
  removeToken(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('auth_token');
  }

  /**
   * Make a GET request
   */
  async get<T>(endpoint: string, requireAuth: boolean = true, token?: string, customHeaders?: Record<string, string>): Promise<T> {
    const config: AxiosRequestConfig = {
      headers: {}
    };

    // Add custom headers first (if provided)
    if (customHeaders) {
      Object.assign(config.headers!, customHeaders);
    }

    if (!requireAuth) {
      delete config.headers!['Authorization'];
    }

    if (token) {
      config.headers!['Authorization'] = `Bearer ${token}`;
    }

    const response = await this.axiosInstance.get<T>(endpoint, config);
    return response.data;
  }

  /**
   * Make a POST request
   */
  async post<T>(endpoint: string, data?: any, requireAuth: boolean = true, token?: string, customHeaders?: Record<string, string>): Promise<T> {
    const config: AxiosRequestConfig = {
      headers: {}
    };

    // Add custom headers first (if provided)
    if (customHeaders) {
      Object.assign(config.headers!, customHeaders);
    }

    if (!requireAuth) {
      delete config.headers!['Authorization'];
    }

    if (token) {
      config.headers!['Authorization'] = `Bearer ${token}`;
    }

    const response = await this.axiosInstance.post<T>(endpoint, data, config);
    return response.data;
  }

  /**
   * Make a PUT request
   */
  async put<T>(endpoint: string, data?: any, requireAuth: boolean = true): Promise<T> {
    const response = await this.axiosInstance.put<T>(endpoint, data);
    return response.data;
  }

  /**
   * Make a PATCH request
   */
  async patch<T>(endpoint: string, data?: any, requireAuth: boolean = true): Promise<T> {
    const response = await this.axiosInstance.patch<T>(endpoint, data);
    return response.data;
  }

  /**
   * Make a DELETE request
   */
  async delete<T>(endpoint: string, requireAuth: boolean = true): Promise<T> {
    const response = await this.axiosInstance.delete<T>(endpoint);
    return response.data;
  }

  /**
   * Make a POST request with FormData (for file uploads)
   */
  async postForm<T>(endpoint: string, formData: FormData, requireAuth: boolean = true): Promise<T> {
    const config: AxiosRequestConfig = {
      headers: {}
    };

    // CRITICAL: Remove Content-Type header to let browser set it automatically with boundary
    // The default 'application/json' header from axios config will break file uploads
    // Browser will automatically set 'multipart/form-data' with proper boundary

    if (!requireAuth) {
      delete config.headers!['Authorization'];
    }

    // Token is automatically added by the request interceptor
    // But we need to ensure Content-Type is not set, so we explicitly delete it
    const response = await this.axiosInstance.post<T>(endpoint, formData, {
      ...config,
      headers: {
        ...config.headers,
        'Content-Type': undefined, // Explicitly remove Content-Type
      },
    });
    return response.data;
  }

  /**
   * Make a streaming POST request (for chat)
   * Supports both JSON and multipart/form-data (for file uploads)
   * Note: Axios doesn't handle streams as well as fetch, so we'll use fetch for this
   * @param endpoint - API endpoint
   * @param data - Request data
   * @param onChunk - Callback for each chunk received
   * @param requireAuth - Whether to require authentication (default: true)
   * @param files - Optional files to upload
   * @param abortSignal - Optional AbortSignal for cancellation
   */
  async postStream(
    endpoint: string,
    data: any,
    onChunk: (chunk: string) => void,
    requireAuth: boolean = true,
    files?: File[],
    abortSignal?: AbortSignal
  ): Promise<void> {
    const baseURL = getApiBaseUrl();
    const token = this.getToken();

    let headers: HeadersInit = {};
    let body: BodyInit;
    let finalEndpoint = endpoint;

    if (files && files.length > 0) {
      // Use multipart/form-data endpoint for file uploads
      finalEndpoint = endpoint.replace('/chat/stream', '/chat/stream/multipart');

      const formData = new FormData();
      formData.append('message', data.message || '');
      if (data.agent_id) formData.append('agent_id', data.agent_id);  // Already a string (UUID)
      if (data.session_id) formData.append('session_id', data.session_id);
      if (data.model) formData.append('model', data.model);
      if (data.enabled_mcps !== undefined && Array.isArray(data.enabled_mcps)) {
        formData.append('enabled_mcps', JSON.stringify(data.enabled_mcps));
      }
      if (data.session_metadata && typeof data.session_metadata === 'object') {
        formData.append('session_metadata', JSON.stringify(data.session_metadata));
      }

      // Add files (limit to 5)
      const filesToUpload = files.slice(0, 5);
      filesToUpload.forEach((file, idx) => {
        formData.append('files', file);
      });

      body = formData;
      // Don't set Content-Type header - browser will set it with boundary
    } else {
      // Use JSON for regular requests
      finalEndpoint = endpoint;
      headers = {
        'Content-Type': 'application/json',
      };
      body = JSON.stringify(data);
    }

    if (requireAuth && token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    // Use external AbortSignal if provided, otherwise create internal one for timeout
    const internalController = new AbortController();
    const timeoutId = setTimeout(() => internalController.abort(), 300000); // 5 minutes timeout (increased for large files)

    // Combine external and internal abort signals
    const signal = abortSignal || internalController.signal;

    // If external signal is provided, also abort on timeout
    if (abortSignal) {
      setTimeout(() => {
        if (!abortSignal.aborted) {
          // Timeout reached but not externally aborted - let it continue
        }
      }, 300000);
    }

    let response: Response;
    try {
      response = await fetch(`${baseURL}${finalEndpoint}`, {
        method: 'POST',
        headers,
        body,
        credentials: 'omit',
        signal: signal,
      });
      clearTimeout(timeoutId);
    } catch (fetchError: any) {
      clearTimeout(timeoutId);
      // Handle abort/cancel
      if (fetchError.name === 'AbortError') {
        // Check if it was user-initiated cancellation
        if (abortSignal?.aborted) {
          throw new Error('CANCELLED');
        }
        throw new Error('Request timeout: The server took too long to respond. Please try again.');
      }
      if (fetchError.name === 'TypeError' && (fetchError.message.includes('Failed to fetch') || fetchError.message.includes('NetworkError'))) {
        throw new Error(`Network error: Cannot connect to ${baseURL}. Please check if the server is running and accessible.`);
      }
      throw new Error(`Network error: ${fetchError.message || 'Unable to reach the server. Please check your connection.'}`);
    }

    if (!response.ok) {
      const errorText = await response.text();
      let errorData: ApiError;
      try {
        errorData = JSON.parse(errorText);
      } catch {
        errorData = { message: errorText || response.statusText };
      }

      if (errorData.detail && Array.isArray(errorData.detail)) {
        const messages = errorData.detail.map((err) => err.msg).join(', ');
        throw new Error(messages);
      }

      throw new Error(
        (typeof errorData.detail === 'string' ? errorData.detail : errorData.message) ||
        'Stream request failed'
      );
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('Response body is not readable');
    }

    const decoder = new TextDecoder();
    let done = false;
    let buffer = '';
    let dataBuffer = '';

    while (!done) {
      // Check if aborted before reading
      if (signal.aborted) {
        reader.cancel();
        throw new Error('CANCELLED');
      }

      const { value, done: doneReading } = await reader.read();
      done = doneReading;
      if (value) {
        buffer += decoder.decode(value, { stream: true });

        // SSE messages are separated by \n\n (double newline)
        // We split by \n and process line by line
        let lines = buffer.split(/\r?\n/);
        buffer = lines.pop() || ''; // Keep incomplete line in buffer

        for (const line of lines) {
          if (line === '') {
            // Empty line indicates end of an SSE message block
            if (dataBuffer) {
              // Dispatch the accumulated data, removing the trailing newline
              onChunk(dataBuffer.replace(/\n$/, ''));
              dataBuffer = '';
            }
          } else if (line.startsWith('data:')) {
            // SSE spec: "data:" prefix, then optional space
            let content = line.substring(5);
            if (content.startsWith(' ')) {
              content = content.substring(1);
            }
            // Check if this looks like JSON (starts with { or is a continuation)
            // If appending to existing dataBuffer that looks like incomplete JSON,
            // don't add newline to preserve JSON integrity
            if (dataBuffer &&
              (dataBuffer.startsWith('{') && !dataBuffer.endsWith('}')) ||
              (dataBuffer.startsWith('[') && !dataBuffer.endsWith(']'))) {
              // Continuing incomplete JSON, don't add newline
              dataBuffer += content;
            } else {
              // Regular content or starting new content
              dataBuffer += content + '\n';
            }
          } else if (line.startsWith(':')) {
            // SSE comment, ignore
            continue;
          }
          // Other fields (event, id, retry) are ignored as they are not used here
        }
      }
    }

    // Process any remaining buffer content
    if (buffer && buffer.startsWith('data:')) {
      let content = buffer.substring(5);
      if (content.startsWith(' ')) content = content.substring(1);
      dataBuffer += content;
    }

    if (dataBuffer) {
      onChunk(dataBuffer.replace(/\n$/, ''));
    }
  }

  // Stripe payment methods
  async createCheckoutSession(planName: string): Promise<{ checkout_url: string; session_id: string }> {
    return this.post('/api/stripe/create-checkout-session', { plan_name: planName });
  }

  async getSubscription(): Promise<any> {
    return this.get('/api/stripe/subscription');
  }

  async cancelSubscription(): Promise<any> {
    return this.post('/api/stripe/cancel-subscription', {});
  }

  async getBillingPortalUrl(): Promise<{ url: string }> {
    return this.get('/api/stripe/billing-portal');
  }

  // Password change method
  async changePassword(currentPassword: string, newPassword: string, passwordConfirm: string): Promise<{ message: string; status: string }> {
    return this.post('/api/auth/change-password', {
      current_password: currentPassword,
      new_password: newPassword,
      password_confirm: passwordConfirm,
    });
  }

  // User Management (Admin)
  async getUsers(): Promise<{ total: number; users: AdminUserListItem[] }> {
    return this.get('/api/user/list');
  }

  async getUserDetails(userId: string): Promise<UserResponse> {
    return this.get(`/api/user/${userId}`);
  }

  async updateUserAdmin(userId: string, data: {
    name?: string;
    role?: string;
    is_active?: boolean;
    cargo_id?: string | null;
    clear_cargo?: boolean;
    password?: string;
  }): Promise<UserResponse> {
    return this.axiosInstance.patch(`/api/user/${userId}`, data).then(res => res.data);
  }

  async deleteUserAdmin(userId: string): Promise<void> {
    return this.delete(`/api/user/${userId}`);
  }

  // Organization Management
  async createOrganization(data: OrganizationCreateInput): Promise<OrganizationResponse> {
    return this.post('/api/organizations', data);
  }

  async getMyOrganization(): Promise<OrganizationWithBranchesResponse | null> {
    try {
      return await this.get('/api/organizations/my');
    } catch (error: any) {
      // Check if it's a 404 No Organization found error
      if (error.message && (error.message.includes('404') || error.message.includes('Nenhuma organização'))) {
        return null;
      }
      throw error;
    }
  }

  async updateOrganization(orgId: string, data: OrganizationUpdateInput): Promise<OrganizationResponse> {
    return this.put(`/api/organizations/${orgId}`, data);
  }

  async getVerticals(): Promise<VerticalOption[]> {
    return this.get('/api/verticals');
  }

  async getAvailableActions(vertical?: string): Promise<{ actions: string[]; vertical?: string }> {
    const params = vertical ? `?vertical=${encodeURIComponent(vertical)}` : '';
    return this.get(`/api/agent-actions/available${params}`);
  }

  async getCategories(vertical?: string): Promise<{ id: number; slug: string; name: string; icon?: string | null; vertical?: string | null }[]> {
    const params = vertical ? `?vertical=${encodeURIComponent(vertical)}` : '';
    return this.get(`/api/categories${params}`);
  }

  async createBranch(orgId: string, data: BranchCreateInput): Promise<BranchResponse> {
    return this.post(`/api/organizations/${orgId}/branches`, data);
  }

  async updateBranch(branchId: string, data: BranchUpdateInput): Promise<BranchResponse> {
    return this.put(`/api/organizations/branches/${branchId}`, data);
  }

  async getBranches(orgId: string): Promise<BranchResponse[]> {
    return this.get(`/api/organizations/${orgId}/branches`);
  }

  /** Get branches for current user's org - isolated endpoint, no org_id needed */
  async getMyBranches(): Promise<BranchResponse[]> {
    return this.get('/api/organizations/my/branches');
  }

  /** Get branches for appointment form - under saude API, guaranteed to work */
  async getSaudeBranches(): Promise<BranchResponse[]> {
    return this.get('/api/saude/branches');
  }

  // Cargo & Professional Management
  async getCargos(orgId: string): Promise<CargoResponse[]> {
    return this.get(`/api/organizations/${orgId}/cargos`);
  }

  async createCargo(orgId: string, data: { name: string; is_medical: boolean }): Promise<CargoResponse> {
    return this.post(`/api/organizations/${orgId}/cargos`, data);
  }

  async createProfessional(branchId: string, data: ProfessionalCreateInput): Promise<ProfessionalWithPasswordResponse> {
    return this.post(`/api/organizations/branches/${branchId}/professionals`, data);
  }

  async getProfessionals(
    branchId: string,
    params?: { page?: number; page_size?: number; search?: string; role?: string; cargo_id?: string; only_medical?: boolean }
  ): Promise<ProfessionalListResponse> {
    const searchParams = new URLSearchParams();
    if (params?.page != null) searchParams.set('page', String(params.page));
    if (params?.page_size != null) searchParams.set('page_size', String(params.page_size));
    if (params?.search) searchParams.set('search', params.search);
    if (params?.role) searchParams.set('role', params.role);
    if (params?.cargo_id) searchParams.set('cargo_id', params.cargo_id);
    if (params?.only_medical === true) searchParams.set('only_medical', 'true');
    const qs = searchParams.toString();
    const data = await this.get<ProfessionalListResponse | ProfessionalResponse[]>(
      `/api/organizations/branches/${branchId}/professionals${qs ? `?${qs}` : ''}`
    );
    // Backend may return { items, total } (paginated) or array (legacy)
    if (Array.isArray(data)) {
      return { items: data, total: data.length };
    }
    return data;
  }

  async updateProfessional(userId: string, data: ProfessionalUpdateInput): Promise<ProfessionalWithPasswordResponse> {
    return this.put(`/api/organizations/professionals/${userId}`, data);
  }

  // Healthcare (Saude) - Dashboard directly
  async getPatients(params?: { name?: string; cpf?: string; limit?: number; offset?: number }): Promise<{ total: number; patients: any[] }> {
    const searchParams = new URLSearchParams();
    if (params?.name) searchParams.set('name', params.name);
    if (params?.cpf) searchParams.set('cpf', params.cpf);
    if (params?.limit) searchParams.set('limit', String(params.limit));
    if (params?.offset) searchParams.set('offset', String(params.offset));
    const qs = searchParams.toString();
    return this.get(`/api/saude/patients${qs ? `?${qs}` : ''}`);
  }

  async getAppointmentDetails(appointmentId: string): Promise<any> {
    return this.get(`/api/saude/appointments/${appointmentId}`);
  }

  async getAppointments(params?: { date_from?: string; date_to?: string; patient_id?: string; branch_id?: string; status?: string }): Promise<{ count: number; appointments: any[] }> {
    const searchParams = new URLSearchParams();
    if (params?.date_from) searchParams.set('date_from', params.date_from);
    if (params?.date_to) searchParams.set('date_to', params.date_to);
    if (params?.patient_id) searchParams.set('patient_id', params.patient_id);
    if (params?.branch_id) searchParams.set('branch_id', params.branch_id);
    if (params?.status) searchParams.set('appt_status', params.status);
    const qs = searchParams.toString();
    return this.get(`/api/saude/appointments${qs ? `?${qs}` : ''}`);
  }

  async getPatientDetails(patientId: string): Promise<any> {
    return this.get(`/api/saude/patients/${patientId}`);
  }

  async getSaudeStats(): Promise<{ patients_total: number; appointments_today: number }> {
    return this.get('/api/saude/stats');
  }

  async createPatient(data: PatientCreateInput): Promise<{ id: string; name: string; message: string }> {
    return this.post('/api/saude/patients', data);
  }

  async updatePatient(patientId: string, data: PatientUpdateInput): Promise<{ id: string; name: string; message: string }> {
    return this.put(`/api/saude/patients/${patientId}`, data);
  }

  async deletePatient(patientId: string): Promise<void> {
    return this.delete(`/api/saude/patients/${patientId}`);
  }

  async createAppointment(data: AppointmentCreateInput): Promise<{ id: string; patient_name: string; date: string; time: string; message: string }> {
    return this.post('/api/saude/appointments', data);
  }

  async updateAppointment(appointmentId: string, data: AppointmentUpdateInput): Promise<{ id: string; message: string }> {
    return this.put(`/api/saude/appointments/${appointmentId}`, data);
  }

  async updateAppointmentStatus(appointmentId: string, status: string): Promise<{ id: string; status: string; message: string }> {
    return this.patch(`/api/saude/appointments/${appointmentId}/status`, { status });
  }

  async getPatientRecords(
    patientId: string,
    params?: { record_type?: string; appointment_id?: string; limit?: number; offset?: number }
  ): Promise<{ total: number; records: any[] }> {
    const searchParams = new URLSearchParams();
    if (params?.record_type) searchParams.set('record_type', params.record_type);
    if (params?.appointment_id) searchParams.set('appointment_id', params.appointment_id);
    if (params?.limit) searchParams.set('limit', String(params.limit));
    if (params?.offset) searchParams.set('offset', String(params.offset));
    const qs = searchParams.toString();
    return this.get(`/api/saude/patients/${patientId}/records${qs ? `?${qs}` : ''}`);
  }

  async getAppointmentRecords(appointmentId: string): Promise<{ records: any[] }> {
    return this.get(`/api/saude/appointments/${appointmentId}/records`);
  }

  async getRecordDetail(recordId: string): Promise<any> {
    return this.get(`/api/saude/records/${recordId}`);
  }
}

// Export singleton instance
export const apiClient = new ApiClient();

// Export types for API responses
export interface LoginResponse {
  access_token: string;
  token_type: string;
}

export interface UserResponse {
  id: string; // UUID
  name: string;
  email: string;
  is_active: boolean;
  role?: string | null;
  avatar_url?: string | null;
  preferences?: Record<string, any>;
  branch_id?: string | null;
  organization_id?: string | null;
  cargo_id?: string | null;
  cargo_name?: string | null;
}

/** User list item from admin list (includes branch and cargo for display). */
export interface AdminUserListItem extends UserResponse {
  branch_id?: string | null;
  branch_name?: string | null;
  cargo_id?: string | null;
  cargo_name?: string | null;
}

export interface ChatRequest {
  message: string;
  agent_id?: string;  // UUID
  session_id?: string;
  model?: string;
  file_search_store_ids?: number[];  // IDs of File Search Stores for RAG
  file_search_file_ids?: number[];   // Specific file IDs for RAG (optional)
  enabled_mcps?: string[];  // List of enabled MCP provider names for this conversation
  session_metadata?: Record<string, any>;  // e.g. {appointment_id, patient_id} for triagem
}

export interface ChatResponse {
  response: string;
  agent_id: string;  // UUID
  agent_name: string;
  session_id?: string;
  model_used?: string;
}

export interface SessionInfo {
  session_id: string;
  message_count: number;
  last_activity?: string | null;
  ttl?: number | null;
  title?: string | null;
}

export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: string;
  id?: string;
  createdAt?: number;
  updatedAt?: number;
  metadata?: Record<string, any>;
  model?: string;
  provider?: string;
  parentId?: string;
}

export interface ConversationHistory {
  session_id: string;
  messages: ConversationMessage[];
  session_metadata?: Record<string, any>;
}

export interface SessionsResponse {
  sessions: string[];
  total: number;
  limit: number;
  offset: number;
  has_more: boolean;
}

// Organization & Branch Interfaces
export interface AddressData {
  cep?: string;
  address?: string;
  number?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
}

export interface VerticalOption {
  id: string;
  label: string;
}

export interface OrganizationCreateInput extends AddressData {
  name: string;
  legal_name: string;
  cnpj: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  vertical?: string;
}

export interface OrganizationUpdateInput extends Partial<OrganizationCreateInput> { }

export interface OrganizationResponse extends OrganizationCreateInput {
  id: string; // UUID
  owner_id: string; // UUID
  created_at: string;
  updated_at: string;
}

export interface BranchCreateInput extends AddressData {
  name: string;
  cnpj?: string;
  phone?: string;
  whatsapp?: string;
  technical_responsible?: string;
  professional_register?: string;
}

export interface BranchUpdateInput extends Partial<BranchCreateInput> { }

export interface BranchResponse extends BranchCreateInput {
  id: string; // UUID
  organization_id: string; // UUID
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface OrganizationWithBranchesResponse extends OrganizationResponse {
  branches: BranchResponse[];
}

export interface CargoResponse {
  id: string; // UUID
  name: string;
  is_medical: boolean;
  organization_id: string; // UUID
}

export interface ProfessionalCreateInput {
  name: string;
  email: string;
  whatsapp?: string;
  professional_register?: string;
  cargo_id: string; // UUID
  role: string;
  is_active: boolean;
}

export interface ProfessionalUpdateInput {
  name?: string;
  email?: string;
  whatsapp?: string;
  professional_register?: string;
  cargo_id?: string; // UUID
  role?: string;
  is_active?: boolean;
  password?: string;
}

export interface ProfessionalResponse extends UserResponse {
  whatsapp?: string;
  professional_register?: string;
  occupation?: string;
  cargo_id?: string; // UUID
  branch_id?: string; // UUID
  cargo?: CargoResponse;
}

export interface ProfessionalWithPasswordResponse extends ProfessionalResponse {
  generated_password: string;
}

export interface ProfessionalListResponse {
  items: ProfessionalResponse[];
  total: number;
}

// Patient address (JSON structure)
export interface PatientAddress {
  street?: string;
  number?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  reference?: string;
}

export interface PatientCreateInput {
  name: string;
  social_name?: string;
  cpf?: string;
  rg?: string;
  rg_issuer?: string;
  mother_name?: string;
  father_name?: string;
  birth_date?: string;
  birth_city?: string;
  birth_state?: string;
  nationality?: string;
  gender?: string;
  marital_status?: string;
  profession?: string;
  phone?: string;
  secondary_phone?: string;
  whatsapp?: string;
  email?: string;
  address?: PatientAddress;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  emergency_contact_relationship?: string;
  notes?: string;
}

export interface PatientUpdateInput extends Partial<PatientCreateInput> {
  is_active?: boolean;
}

export interface AppointmentCreateInput {
  branch_id: string;
  patient_id: string;
  professional_id?: string;
  specialty?: string;
  appointment_type?: string;
  urgency?: string;
  consultation_type?: string;
  health_insurance_name?: string;
  health_insurance_plan?: string;
  health_insurance_number?: string;
  health_insurance_validity?: string;
  scheduled_date: string;
  scheduled_time: string;
  duration_minutes?: number;
  reason?: string;
  notes?: string;
}

export interface AppointmentUpdateInput {
  branch_id?: string;
  professional_id?: string;
  specialty?: string;
  appointment_type?: string;
  urgency?: string;
  consultation_type?: string;
  health_insurance_name?: string;
  health_insurance_plan?: string;
  health_insurance_number?: string;
  health_insurance_validity?: string;
  scheduled_date?: string;
  scheduled_time?: string;
  duration_minutes?: number;
  reason?: string;
  notes?: string;
}
