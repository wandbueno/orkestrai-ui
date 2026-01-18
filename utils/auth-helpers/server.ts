'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getURL, getErrorRedirect, getStatusRedirect } from '@/utils/helpers';
import { getAuthTypes } from '@/utils/auth-helpers/settings';

function isValidEmail(email: string) {
  var regex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}$/;
  return regex.test(email);
}

export async function redirectToPath(path: string) {
  return redirect(path);
}

export async function SignOut(formData: FormData) {
  const cookieStore = await cookies();

  // Delete cookie in multiple ways to ensure it's removed regardless of how it was set
  // Try with domain (production)
  cookieStore.delete({
    name: 'auth_token',
    path: '/',
    domain: process.env.NODE_ENV === 'production' ? '.orkestrai.com.br' : undefined,
  });
  
  // Try without domain (development/local)
  cookieStore.delete({
    name: 'auth_token',
    path: '/',
  });
  
  // Also try simple delete as fallback
  cookieStore.delete('auth_token');

  return redirect('/signin?cleared=true');
}

export async function deleteAccountLogout() {
  const cookieStore = await cookies();

  // Delete cookie in multiple ways to ensure it's removed regardless of how it was set
  // Try with domain (production)
  cookieStore.delete({
    name: 'auth_token',
    path: '/',
    domain: process.env.NODE_ENV === 'production' ? '.orkestrai.com.br' : undefined,
  });
  
  // Try without domain (development/local)
  cookieStore.delete({
    name: 'auth_token',
    path: '/',
  });
  
  // Also try simple delete as fallback
  cookieStore.delete('auth_token');

  return redirect('/');
}

export async function signInWithEmail(formData: FormData) {
  // Magic link sign-in is not currently supported by the backend
  // Redirect to password sign-in instead
  const cookieStore = await cookies();
  cookieStore.set('preferredSignInView', 'password_signin', { path: '/' });

  return getErrorRedirect(
    '/signin',
    'Magic link sign-in not available',
    'Please use password sign-in instead.'
  );
}

export async function requestPasswordUpdate(formData: FormData) {
  // Get form data
  const email = String(formData.get('email')).trim();
  let redirectPath: string;

  if (!isValidEmail(email)) {
    redirectPath = getErrorRedirect(
      '/dashboard/signin/forgot_password',
      'Invalid email address.',
      'Please try again.'
    );
    return redirectPath;
  }

  try {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.orkestrai.com.br';
    const response = await fetch(`${API_BASE_URL}/api/auth/forgot-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });

    // Backend always returns success for security reasons
    if (response.ok) {
      redirectPath = getStatusRedirect(
        '/dashboard/signin/forgot_password',
        'Success!',
        'Please check your email for a password reset link. You may now close this tab.',
        true
      );
    } else {
      const error = await response.json();
      const errorMessage = error.detail?.[0]?.msg || error.message || 'Password reset email could not be sent.';
      redirectPath = getErrorRedirect(
        '/dashboard/signin/forgot_password',
        'Hmm... Something went wrong.',
        errorMessage
      );
    }
  } catch (error: any) {
    redirectPath = getErrorRedirect(
      '/dashboard/signin/forgot_password',
      'Hmm... Something went wrong.',
      error.message || 'Password reset email could not be sent.'
    );
  }

  return redirectPath;
}

export async function signInWithPassword(formData: FormData) {
  const cookieStore = await cookies();
  const email = String(formData.get('email')).trim();
  const password = String(formData.get('password')).trim();
  let redirectPath: string;

  // Validate email and password
  if (!email || !password) {
    redirectPath = getErrorRedirect(
      '/signin',
      'Sign in failed.',
      'Email and password are required.'
    );
    return redirectPath;
  }

  try {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.orkestrai.com.br';

    // Validate API URL is configured
    if (!process.env.NEXT_PUBLIC_API_BASE_URL) {
      console.error('[SignIn] NEXT_PUBLIC_API_BASE_URL not configured, using default:', API_BASE_URL);
    }

    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
      cache: 'no-store', // Don't cache login requests
    });

    if (!response.ok) {
      let errorMessage = 'Sign in failed.';
      try {
        const error = await response.json();
        // Handle nested detail structure: error.detail.detail[0].msg or error.detail[0].msg or error.message
        if (error.detail) {
          if (Array.isArray(error.detail)) {
            errorMessage = error.detail[0]?.msg || error.message || 'Sign in failed.';
          } else if (error.detail.detail && Array.isArray(error.detail.detail)) {
            errorMessage = error.detail.detail[0]?.msg || error.detail.message || error.message || 'Sign in failed.';
          } else if (error.detail.message) {
            errorMessage = error.detail.message;
          } else if (typeof error.detail === 'string') {
            errorMessage = error.detail;
          }
        } else {
          errorMessage = error.message || 'Sign in failed.';
        }
      } catch (parseError) {
        // If response is not JSON, use status text
        errorMessage = response.statusText || 'Sign in failed.';
      }
      redirectPath = getErrorRedirect(
        '/signin',
        'Sign in failed.',
        errorMessage
      );
    } else {
      const data = await response.json();

      // Validate that we received an access_token
      if (!data.access_token) {
        redirectPath = getErrorRedirect(
          '/signin',
          'Sign in failed.',
          'Invalid response from server. Please try again.'
        );
        return redirectPath;
      }

      // Store token in cookie (HttpOnly for security)
      // Note: secure should only be true for HTTPS, not HTTP
      // In production with HTTP, we need secure: false
      cookieStore.set('auth_token', data.access_token, {
        path: '/',
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        domain: process.env.NODE_ENV === 'production' ? '.orkestrai.com.br' : undefined,
        maxAge: 60 * 60 * 24 * 7, // 7 days
      });
      cookieStore.set('preferredSignInView', 'password_signin', { path: '/' });
      redirectPath = '/ai-chat';
    }
  } catch (error: any) {
    // Better error handling for connection issues
    let errorMessage = 'You could not be signed in.';
    let errorTitle = 'Hmm... Something went wrong.';

    if (error.message && error.message.includes('fetch failed')) {
      errorTitle = 'Connection Error';
      errorMessage = 'Unable to connect to the server. Please check if the backend is running and accessible.';
      console.error('[SignIn] Connection error:', {
        apiUrl: process.env.NEXT_PUBLIC_API_BASE_URL || 'https://orkestrai.com.br',
        error: error.message,
        cause: error.cause
      });
    } else if (error.message) {
      errorMessage = error.message;
    }

    redirectPath = getErrorRedirect(
      '/signin',
      errorTitle,
      errorMessage
    );
  }

  return redirectPath;
}

export async function signUp(formData: FormData) {
  const cookieStore = await cookies();
  const email = String(formData.get('email')).trim();
  const password = String(formData.get('password')).trim();
  const passwordConfirm = String(formData.get('passwordConfirm') || formData.get('password')).trim();
  const name = String(formData.get('name') || email.split('@')[0]).trim(); // Use name from form or email prefix as default
  const invitationCode = String(formData.get('invitationCode') || '').trim(); // Invitation code
  const dataProcessingConsent = formData.get('consent') === 'on'; // Checkbox sends 'on' if checked

  let redirectPath: string;

  if (!isValidEmail(email)) {
    redirectPath = getErrorRedirect(
      '/signup',
      'Invalid email address.',
      'Please try again.'
    );
    return redirectPath;
  }

  // Check if invitation code is required by fetching auth config
  // Note: This is a server-side check, so we can't use the client-side function
  // We'll validate on the backend, but we can provide better UX by checking here too
  // For now, we'll let the backend handle the validation
  // If invitationCode is empty, we'll still send it to backend and let backend decide

  if (!dataProcessingConsent) {
    redirectPath = getErrorRedirect(
      '/signup',
      'Consentimento obrigatório.',
      'Você precisa concordar com o processamento de dados para criar uma conta.'
    );
    return redirectPath;
  }

  try {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.orkestrai.com.br';

    // Validate API URL is configured
    if (!process.env.NEXT_PUBLIC_API_BASE_URL) {
      console.error('[SignUp] NEXT_PUBLIC_API_BASE_URL not configured, using default:', API_BASE_URL);
    }

    // Register user
    const registerResponse = await fetch(`${API_BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name,
        email,
        password,
        password_confirm: passwordConfirm,
        invitation_code: invitationCode,
        data_processing_consent: dataProcessingConsent,
      }),
    });

    if (!registerResponse.ok) {
      let errorMessage = 'Sign up failed.';
      try {
        const error = await registerResponse.json();
        // Handle nested detail structure: error.detail.detail[0].msg or error.detail[0].msg or error.message
        if (error.detail) {
          if (Array.isArray(error.detail)) {
            errorMessage = error.detail[0]?.msg || error.message || 'Sign up failed.';
          } else if (error.detail.detail && Array.isArray(error.detail.detail)) {
            errorMessage = error.detail.detail[0]?.msg || error.detail.message || error.message || 'Sign up failed.';
          } else if (error.detail.message) {
            errorMessage = error.detail.message;
          } else if (error.detail.msg) {
            errorMessage = error.detail.msg;
          }
        } else {
          errorMessage = error.message || 'Sign up failed.';
        }
      } catch (parseError) {
        // If response is not JSON, use status text
        errorMessage = registerResponse.statusText || 'Sign up failed.';
      }
      redirectPath = getErrorRedirect(
        '/signup',
        'Sign up failed.',
        errorMessage
      );
      return redirectPath;
    }

    // Auto-login after registration
    const loginResponse = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });

    if (!loginResponse.ok) {
      let errorMessage = 'Please try signing in manually.';
      try {
        const error = await loginResponse.json();
        // Handle nested detail structure
        if (error.detail) {
          if (Array.isArray(error.detail)) {
            errorMessage = error.detail[0]?.msg || error.message || 'Please try signing in manually.';
          } else if (error.detail.detail && Array.isArray(error.detail.detail)) {
            errorMessage = error.detail.detail[0]?.msg || error.detail.message || error.message || 'Please try signing in manually.';
          } else if (error.detail.message) {
            errorMessage = error.detail.message;
          } else if (typeof error.detail === 'string') {
            errorMessage = error.detail;
          }
        } else {
          errorMessage = error.message || 'Please try signing in manually.';
        }
      } catch (parseError) {
        errorMessage = loginResponse.statusText || 'Please try signing in manually.';
      }
      redirectPath = getErrorRedirect(
        '/signin',
        'Account created but login failed.',
        errorMessage
      );
      return redirectPath;
    }

    const loginData = await loginResponse.json();
    // Store token in cookie
    // Note: secure should only be true for HTTPS, not HTTP
    cookieStore.set('auth_token', loginData.access_token, {
      path: '/',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      domain: process.env.NODE_ENV === 'production' ? '.orkestrai.com.br' : undefined,
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    redirectPath = '/ai-chat';
  } catch (error: any) {
    // Better error handling for connection issues
    let errorMessage = 'You could not be signed up.';
    let errorTitle = 'Hmm... Something went wrong.';

    if (error.message && error.message.includes('fetch failed')) {
      errorTitle = 'Connection Error';
      errorMessage = 'Unable to connect to the server. Please check if the backend is running and accessible.';
      console.error('[SignUp] Connection error:', {
        apiUrl: process.env.NEXT_PUBLIC_API_BASE_URL || 'https://orkestrai.com.br',
        error: error.message,
        cause: error.cause
      });
    } else if (error.message) {
      errorMessage = error.message;
    }

    redirectPath = getErrorRedirect(
      '/signup',
      errorTitle,
      errorMessage
    );
  }

  return redirectPath;
}

export async function updatePassword(formData: FormData) {
  const password = String(formData.get('password')).trim();
  const passwordConfirm = String(formData.get('passwordConfirm')).trim();
  const token = String(formData.get('token') || '').trim();
  const email = String(formData.get('email') || '').trim();
  let redirectPath: string;

  // Check that the password and confirmation match
  if (password !== passwordConfirm) {
    redirectPath = getErrorRedirect(
      '/dashboard/signin/update_password',
      'Your password could not be updated.',
      'Passwords do not match.'
    );
    return redirectPath;
  }

  // For password reset, we need token and email
  if (token && email) {
    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.orkestrai.com.br';
      const response = await fetch(`${API_BASE_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token,
          email,
          new_password: password,
          password_confirm: passwordConfirm,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        const errorMessage = error.detail?.[0]?.msg || error.message || 'Your password could not be updated.';
        redirectPath = getErrorRedirect(
          '/dashboard/signin/update_password',
          'Your password could not be updated.',
          errorMessage
        );
      } else {
        redirectPath = getStatusRedirect(
          '/dashboard/signin/password_signin',
          'Success!',
          'Your password has been updated. Please sign in with your new password.'
        );
      }
    } catch (error: any) {
      redirectPath = getErrorRedirect(
        '/dashboard/signin/update_password',
        'Hmm... Something went wrong.',
        error.message || 'Your password could not be updated.'
      );
    }
  } else {
    // If no token/email, this is a regular password update (not implemented in backend yet)
    redirectPath = getErrorRedirect(
      '/dashboard/signin/update_password',
      'Password update not available.',
      'Please use the password reset link from your email.'
    );
  }

  return redirectPath;
}

export async function updateEmail(formData: FormData) {
  // Email update not yet implemented in backend
  return getErrorRedirect(
    '/dashboard/settings',
    'Email update not available',
    'This feature is not yet available. Please contact support if you need to change your email.'
  );
}

export async function updateName(formData: FormData) {
  // Name update not yet implemented in backend
  // This would require a PUT /api/user/profile endpoint
  return getErrorRedirect(
    '/dashboard/settings',
    'Name update not available',
    'This feature is not yet available. Please contact support if you need to change your name.'
  );
}
