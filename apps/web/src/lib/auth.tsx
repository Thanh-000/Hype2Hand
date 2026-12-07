"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Eye, EyeOff, X } from "lucide-react";
import {
  getMe,
  getStoredToken,
  loginAccount,
  logoutAccount,
  registerAccount,
  setStoredToken,
  subscribeTokenChange,
} from "@/lib/api";
import type { AuthMeResponse, AuthTokenResponse } from "@/lib/types";

export type AuthUser = {
  user_id: string;
  display_name: string;
  email: string;
  roles: string[];
};

type AuthContextValue = {
  token: string;
  user: AuthUser | null;
  ready: boolean;
  openAuth: (mode?: "login" | "register") => void;
  closeAuth: () => void;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}

function applyTokenResponse(payload: AuthTokenResponse, fallbackEmail: string): AuthUser {
  setStoredToken(payload.access_token);
  return {
    user_id: payload.user_id,
    display_name: payload.display_name,
    email: fallbackEmail,
    roles: payload.roles,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState("");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);
  const [dialog, setDialog] = useState<null | "login" | "register">(null);
  const justAppliedTokenRef = useRef("");

  const refreshUser = useCallback(async () => {
    const stored = getStoredToken();
    setToken(stored);
    if (!stored) {
      setUser(null);
      setReady(true);
      return;
    }
    if (stored === justAppliedTokenRef.current) {
      justAppliedTokenRef.current = "";
      setReady(true);
      return;
    }
    try {
      const me = (await getMe(stored)) as AuthMeResponse;
      setUser({
        user_id: me.user_id,
        display_name: me.display_name,
        email: me.email,
        roles: me.roles,
      });
    } catch {
      setStoredToken("");
      setToken("");
      setUser(null);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
    return subscribeTokenChange(() => {
      void refreshUser();
    });
  }, [refreshUser]);

  const openAuth = useCallback((mode: "login" | "register" = "login") => {
    setDialog(mode);
  }, []);
  const closeAuth = useCallback(() => setDialog(null), []);

  const logout = useCallback(async () => {
    const stored = getStoredToken();
    setStoredToken("");
    setToken("");
    setUser(null);
    try {
      if (stored) await logoutAccount(stored);
    } catch {
      // Ignore network errors during logout
    }
  }, []);

  const value = useMemo(
    () => ({ token, user, ready, openAuth, closeAuth, logout, refreshUser }),
    [token, user, ready, openAuth, closeAuth, logout, refreshUser]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      {dialog && (
        <AuthDialog
          initialMode={dialog}
          onClose={closeAuth}
          onSuccess={(payload, email) => {
            justAppliedTokenRef.current = payload.access_token;
            setToken(payload.access_token);
            setUser(applyTokenResponse(payload, email));
            setReady(true);
            setDialog(null);
          }}
        />
      )}
    </AuthContext.Provider>
  );
}

function AuthDialog({
  initialMode,
  onClose,
  onSuccess,
}: {
  initialMode: "login" | "register";
  onClose: () => void;
  onSuccess: (payload: AuthTokenResponse, email: string) => void;
}) {
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const validate = () => {
    const next: Record<string, string> = {};
    if (mode === "register" && displayName.trim().length < 2) {
      next.displayName = "Tên hiển thị cần ít nhất 2 ký tự.";
    }
    if (!email.trim() || !email.includes("@")) {
      next.email = "Nhập địa chỉ email hợp lệ có ký tự @.";
    }
    if (password.length < 8) {
      next.password = "Mật khẩu cần tối thiểu 8 ký tự.";
    }
    return next;
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      if (errors.email) emailRef.current?.focus();
      return;
    }
    setBusy(true);
    setServerError("");
    try {
      const payload =
        mode === "login"
          ? await loginAccount({ email: email.trim(), password })
          : await registerAccount({
              email: email.trim(),
              password,
              display_name: displayName.trim(),
            });
      onSuccess(payload, email.trim());
    } catch (reason) {
      setServerError(
        reason instanceof Error ? reason.message : "Không thể xác thực tài khoản."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 grid place-items-center bg-ink/55 p-4 backdrop-blur-[2px]"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-dialog-title"
        className="w-full max-w-md rounded-xl border border-ink/15 bg-paper p-6 text-ink shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-rust">Tài khoản Hype2Hand</p>
            <h2 id="auth-dialog-title" className="mt-1 text-2xl font-semibold tracking-tight">
              {mode === "login" ? "Đăng nhập" : "Tạo tài khoản mới"}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Đóng hộp thoại đăng nhập"
            onClick={onClose}
            className="h2h-btn grid size-11 shrink-0 place-items-center rounded-md border border-ink/15 text-ink hover:bg-sand"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form className="mt-5 space-y-4" noValidate onSubmit={submit}>
          {serverError && (
            <div
              role="alert"
              className="rounded-lg border border-danger/25 bg-danger-soft p-3 text-sm font-medium text-danger"
            >
              {serverError}
            </div>
          )}

          {mode === "register" && (
            <div>
              <label htmlFor="auth-display-name" className="block text-sm font-medium text-ink">
                Tên hiển thị <span className="text-rust">*</span>
              </label>
              <input
                id="auth-display-name"
                name="name"
                autoComplete="name"
                value={displayName}
                aria-invalid={Boolean(fieldErrors.displayName)}
                aria-describedby={fieldErrors.displayName ? "auth-name-err" : undefined}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  if (fieldErrors.displayName && e.target.value.trim().length >= 2) {
                    setFieldErrors((prev) => ({ ...prev, displayName: "" }));
                  }
                }}
                className="mt-1.5 block min-h-12 w-full rounded-lg border border-ink/25 bg-surface px-3.5 text-base text-ink"
                placeholder="Nguyễn Văn A"
              />
              {fieldErrors.displayName && (
                <p id="auth-name-err" className="mt-1 text-sm text-danger">
                  {fieldErrors.displayName}
                </p>
              )}
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-sm font-medium text-ink">
              Email <span className="text-rust">*</span>
            </label>
            <input
              ref={emailRef}
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "auth-email-err" : undefined}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email && e.target.value.includes("@")) {
                  setFieldErrors((prev) => ({ ...prev, email: "" }));
                }
              }}
              className="mt-1.5 block min-h-12 w-full rounded-lg border border-ink/25 bg-surface px-3.5 text-base text-ink"
              placeholder="ban@example.com"
            />
            {fieldErrors.email && (
              <p id="auth-email-err" className="mt-1 text-sm text-danger">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-sm font-medium text-ink">
              Mật khẩu <span className="text-rust">*</span>
            </label>
            <div className="relative mt-1.5">
              <input
                id="auth-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={password}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? "auth-password-err" : "auth-password-help"}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password && e.target.value.length >= 8) {
                    setFieldErrors((prev) => ({ ...prev, password: "" }));
                  }
                }}
                className="block min-h-12 w-full rounded-lg border border-ink/25 bg-surface py-2 pr-12 pl-3.5 text-base text-ink"
                placeholder="Tối thiểu 8 ký tự"
              />
              <button
                type="button"
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute top-1/2 right-1 grid size-10 -translate-y-1/2 place-items-center rounded-md text-muted hover:text-ink"
              >
                {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>
            {fieldErrors.password ? (
              <p id="auth-password-err" className="mt-1 text-sm text-danger">
                {fieldErrors.password}
              </p>
            ) : (
              <p id="auth-password-help" className="mt-1 text-sm text-muted">
                Cho phép dán mật khẩu từ trình quản lý mật khẩu.
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={busy}
            className="h2h-btn inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-rust px-5 text-base font-medium text-paper hover:bg-rust-hover disabled:cursor-not-allowed disabled:opacity-55"
          >
            {busy ? "Đang xác thực…" : mode === "login" ? "Đăng nhập" : "Tạo tài khoản"}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setServerError("");
            setFieldErrors({});
            setMode(mode === "login" ? "register" : "login");
          }}
          className="mt-3 min-h-11 w-full text-center text-sm font-medium text-rust underline-offset-4 hover:underline"
        >
          {mode === "login"
            ? "Chưa có tài khoản? Tạo tài khoản mới"
            : "Đã có tài khoản? Quay lại đăng nhập"}
        </button>
      </div>
    </div>
  );
}
