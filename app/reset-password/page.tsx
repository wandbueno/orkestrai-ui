import DefaultAuth from '@/components/auth';
import { redirect } from 'next/navigation';
import ResetPasswordForm from '@/components/auth-ui/ResetPasswordForm';

export default async function ResetPassword({
  searchParams
}: {
  searchParams: Promise<{
    token?: string;
    email?: string;
    error?: string;
    error_description?: string;
    status?: string;
    status_description?: string;
  }>;
}) {
  const resolvedSearchParams = await searchParams;
  
  const token = resolvedSearchParams.token || '';
  const email = resolvedSearchParams.email || '';
  
  // If no token or email, redirect to forgot password page
  if (!token || !email) {
    redirect('/signin/forgot_password?error=invalid_link&error_description=Link inválido ou expirado. Solicite um novo link de recuperação.');
  }

  return (
    <DefaultAuth viewProp="update_password">
      <div>
        <ResetPasswordForm 
          token={token} 
          email={email}
          error={resolvedSearchParams.error}
          errorDescription={resolvedSearchParams.error_description}
          status={resolvedSearchParams.status}
          statusDescription={resolvedSearchParams.status_description}
        />
      </div>
    </DefaultAuth>
  );
}
