import DefaultAuth from '@/components/auth';
import AuthUI from '@/components/auth/AuthUI';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { getUser } from '@/utils/auth/queries';
import { shouldShowDashboardSidebar } from '@/lib/roles';
import {
  getAuthTypes,
  getViewTypes,
  getDefaultSignInView,
  getRedirectMethod
} from '@/utils/auth-helpers/settings';

export default async function SignIn({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ 
    disable_button?: boolean;
    error?: string;
    error_description?: string;
    status?: string;
    status_description?: string;
  }>;
}) {
  const { allowOauth, allowEmail, allowPassword } = getAuthTypes();
  const viewTypes = getViewTypes();
  const redirectMethod = getRedirectMethod();

  // Await params and searchParams in Next.js 15
  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;

  // Declare 'viewProp' and initialize with the default value
  let viewProp: string;

  // Assign url id to 'viewProp' if it's a valid string and ViewTypes includes it
  if (typeof resolvedParams.id === 'string' && viewTypes.includes(resolvedParams.id)) {
    viewProp = resolvedParams.id;
  } else {
    const cookieStore = await cookies();
    const preferredSignInView =
      cookieStore.get('preferredSignInView')?.value || null;
    viewProp = getDefaultSignInView(preferredSignInView);
    // Redirect to /signin for password_signin, /signup for signup
    if (viewProp === 'password_signin') {
      return redirect('/signin');
    } else if (viewProp === 'signup') {
      return redirect('/signup');
    }
    return redirect(`/signin`);
  }

  // Check if the user is already logged in and redirect by role (dashboard vs ai-chat)
  const user = await getUser();

  if (user && viewProp !== 'update_password') {
    const targetPath = shouldShowDashboardSidebar(user.role) ? '/dashboard' : '/ai-chat';
    return redirect(targetPath);
  } else if (!user && viewProp === 'update_password') {
    return redirect('/signin');
  }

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
