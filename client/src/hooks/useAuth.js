import { useEffect, useState } from 'react';
import { api, getAuthToken, setAuthToken } from '../services/api';
import { MIN_PASSWORD_LENGTH, STORAGE_KEYS } from '../config/constants';
import { parseAge } from '../utils/validators';

function readSavedUser() {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.user);
    const token = getAuthToken();
    return saved && token ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

/**
 * Session + sign in / sign up form state.
 * Owns: current user, token hydration, auth form fields, logout, 401 handling.
 *
 * @param {object}   deps
 * @param {Function} deps.showToast
 * @param {Function} deps.onAuthenticated  (user) => void   called after a successful sign in / up
 */
export function useAuth({ showToast, onAuthenticated }) {
  const [currentUser, setCurrentUser] = useState(readSavedUser);

  const [authMode, setAuthMode] = useState('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [age, setAge] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Keep the stored copy of the user in sync (cleared on logout).
  useEffect(() => {
    try {
      if (currentUser) {
        if (rememberMe) localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(currentUser));
      } else {
        localStorage.removeItem(STORAGE_KEYS.user);
      }
    } catch {
      // storage unavailable — the session simply will not survive a reload
    }
  }, [currentUser, rememberMe]);

  /** Returns true when the error was a 401 and the session was cleared. */
  const handleUnauthorized = (err) => {
    if (err?.status === 401) {
      setAuthToken('');
      setCurrentUser(null);
      showToast('Your session expired. Please sign in again.', 'error');
      return true;
    }
    return false;
  };

  const changeAuthMode = (mode) => {
    setAuthMode(mode);
    setAuthError('');
  };

  const validateSignUp = () => {
    if (!name.trim()) return 'Please enter your full name.';
    if (!parseAge(age).valid) return 'Please enter a valid age between 16 and 100.';
    if (password !== confirmPassword) return 'Passwords do not match.';
    if (password.length < MIN_PASSWORD_LENGTH) {
      return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
    }
    return '';
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);

    if (authMode === 'signup') {
      const problem = validateSignUp();
      if (problem) {
        setAuthError(problem);
        setAuthLoading(false);
        return;
      }
    }

    try {
      const data =
        authMode === 'signup'
          ? await api.signUp({
              name: name.trim(),
              email: email.trim(),
              password,
              age: age ? Number(age) : null,
            })
          : await api.signIn({ email: email.trim(), password });

      setAuthToken(data.token);
      setCurrentUser(data.user);
      onAuthenticated?.(data.user);
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const logout = () => {
    setAuthToken('');
    setCurrentUser(null);
    setName('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setAge('');
  };

  return {
    currentUser,
    setCurrentUser,
    handleUnauthorized,
    logout,
    authForm: {
      mode: authMode,
      onModeChange: changeAuthMode,
      name,
      onNameChange: setName,
      age,
      onAgeChange: setAge,
      email,
      onEmailChange: setEmail,
      password,
      onPasswordChange: setPassword,
      confirmPassword,
      onConfirmPasswordChange: setConfirmPassword,
      showPassword,
      onToggleShowPassword: () => setShowPassword((v) => !v),
      rememberMe,
      onRememberMeChange: setRememberMe,
      error: authError,
      loading: authLoading,
      onSubmit: handleAuthSubmit,
    },
  };
}
