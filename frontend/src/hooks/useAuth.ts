
import { useCallback, useEffect, useState } from "react";

import authService from "../services/authService";

import type {
  AuthenticatedUser,
  LoginRequest,
} from "../types/api";

interface AuthState {
  user: AuthenticatedUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export function useAuth() {
  const [state, setState] = useState<AuthState>({
    user: null,
    accessToken: null,
    isAuthenticated: false,
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const session = await authService.restoreSession();

        if (!active) return;

        setState({
          user: session?.user ?? null,
          accessToken: session?.accessToken ?? null,
          isAuthenticated: Boolean(session),
          isLoading: false,
          error: null,
        });
      } catch {
        if (!active) return;

        setState({
          user: null,
          accessToken: null,
          isAuthenticated: false,
          isLoading: false,
          error: "Unable to restore your session.",
        });
      }
    }

    initialize();

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials: LoginRequest) => {
    setState((previous) => ({
      ...previous,
      isLoading: true,
      error: null,
    }));

    try {
      const session = await authService.login(credentials);

      setState({
        user: session.user,
        accessToken: session.accessToken,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });

      return session.user;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Login failed. Please try again.";

      setState((previous) => ({
        ...previous,
        isLoading: false,
        error: message,
      }));

      throw error;
    }
  }, []);

  const logout = useCallback(() => {
    authService.logout();

    setState({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
    });
  }, []);

  const clearError = useCallback(() => {
    setState((previous) => ({
      ...previous,
      error: null,
    }));
  }, []);

  return {
    ...state,
    login,
    logout,
    clearError,
  };
}

export default useAuth;
