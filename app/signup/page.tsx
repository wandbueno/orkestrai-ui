import DefaultAuth from '@/components/auth';
import AuthUI from '@/components/auth/AuthUI';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { getUser } from '@/utils/auth/queries';
import {
  getAuthTypes,
  getRedirectMethod,
  getAuthConfig
} from '@/utils/auth-helpers/settings';

export default async function SignUp({
  searchParams
}: {
  searchParams: Promise<{
    disable_button?: boolean;
    error?: string;
    error_description?: string;
    status?: string;
    status_description?: string;
    code?: string;  // Invitation code
  }>;
}) {
  const { allowOauth, allowEmail, allowPassword } = getAuthTypes();
  const redirectMethod = getRedirectMethod();

  // Await searchParams in Next.js 15
  const resolvedSearchParams = await searchParams;

  // Get auth configuration from backend
  const authConfig = await getAuthConfig();
  const invitationCode = resolvedSearchParams.code;

  // Check for invitation code - redirect to signin if required but not provided
  if (authConfig.requireInvitationCode && !invitationCode) {
    return redirect('/signin?error=Código de convite obrigatório&error_description=Você precisa de um código de convite válido para criar uma conta.');
  }

  // Check if the user is already logged in and redirect to ai-chat if so
  const user = await getUser();

  if (user) {
    return redirect('/ai-chat');
  }

  // Use signup view
  const viewProp = 'signup';

  return (
    <DefaultAuth viewProp={viewProp}>
      <div>
        <AuthUI
          viewProp={viewProp}
          user={user}
          allowPassword={allowPassword}
          allowEmail={allowEmail}
          redirectMethod={redirectMethod}
          disableButton={resolvedSearchParams.disable_button}
          allowOauth={allowOauth}
          error={resolvedSearchParams.error}
          errorDescription={resolvedSearchParams.error_description}
          status={resolvedSearchParams.status}
          statusDescription={resolvedSearchParams.status_description}
          invitationCode={invitationCode}
          requireInvitationCode={authConfig.requireInvitationCode}
        />
      </div>
    </DefaultAuth>
  );
}

