
import api from "../lib/api";
import type {
  AuthenticatedUser,
  LoginRequest,
} from "../types/api";

const TOKEN_KEY = "nioryx_access_token";

export const authService = {
  async login(credentials: LoginRequest) {
    const response = await api.login(credentials);

    if (!response.access_token) {
      throw new Error("The server did not return an access token.");
    }

    sessionStorage.setItem(TOKEN_KEY, response.access_token);

    try {
      const user = await api.getCurrentUser(response.access_token);

      return {
        accessToken: response.access_token,
        user,
      };
    } catch (error) {
      sessionStorage.removeItem(TOKEN_KEY);
      throw error;
    }
  },

  async restoreSession(): Promise<{
    accessToken: string;
    user: AuthenticatedUser;
  } | null> {
    const accessToken = sessionStorage.getItem(TOKEN_KEY);

    if (!accessToken) {
      return null;
    }

    try {
      const user = await api.getCurrentUser(accessToken);

      return { accessToken, user };
    } catch {
      sessionStorage.removeItem(TOKEN_KEY);
      return null;
    }
  },

  getToken(): string | null {
    return sessionStorage.getItem(TOKEN_KEY);
  },

  logout(): void {
    sessionStorage.removeItem(TOKEN_KEY);
  },
};

export default authService;
