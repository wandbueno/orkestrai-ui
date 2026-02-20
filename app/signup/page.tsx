import DefaultAuth from '@/components/auth';
import AuthUI from '@/components/auth/AuthUI';
import { redirect } from 'next/navigation';
import { getUser } from '@/utils/auth/queries';
import { shouldShowDashboardSidebar } from '@/lib/roles';
import {
  getAuthTypes,
  getRedirectMethod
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
  }>;
}) {
  const { allowOauth, allowEmail, allowPassword } = getAuthTypes();
  const redirectMethod = getRedirectMethod();

  // Await searchParams in Next.js 15
  const resolvedSearchParams = await searchParams;

  // Check if the user is already logged in and redirect by role (dashboard vs ai-chat)
  const user = await getUser();

  if (user) {
    const targetPath = shouldShowDashboardSidebar(user.role) ? '/dashboard' : '/ai-chat';
    return redirect(targetPath);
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
        />
      </div>
    </DefaultAuth>
  );
}

