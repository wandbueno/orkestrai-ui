import { getUser } from '@/utils/auth/queries';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';

export default async function Dashboard() {
  // Check if token exists first (middleware already handles missing token)
  const cookieStore = await cookies();
  const authToken = cookieStore.get('auth_token')?.value;
  
  // If no token, middleware should have redirected, but double-check
  if (!authToken) {
    return redirect('/dashboard/signin/password_signin');
  }
  
  // Verify token is valid by getting user
  const user = await getUser();

  // If user is null, token is invalid - redirect to API route to clear cookie
  if (!user) {
    // Token exists but is invalid - use API route to clear cookie and redirect
    return redirect(`/api/auth/clear-invalid-token?redirect=/dashboard/signin/password_signin`);
  }
  
  // User is authenticated, redirect to main dashboard
  return redirect('/dashboard/main');
}
