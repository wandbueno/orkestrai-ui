import { getUser, getUserDetails } from '@/utils/auth/queries';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import EditAgent from '@/components/dashboard/agents/EditAgent';

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

// Define agent type
interface Category {
  id: number;
  slug: string;
  name: string;
}

interface Agent {
  id: string;  // UUID
  name: string;
  description?: string;
  agent_type: string;
  instruction?: string;
  model: string;
  tools?: string[];
  use_file_search?: boolean;
  workflow_config?: any;
  custom_config?: any;
  is_favorite: boolean;
  is_public?: boolean;
  icon?: string | null;
  categories?: Category[];
  user_id: string;
  created_at: string;
  updated_at: string;
}

async function getAgent(agentId: string): Promise<Agent | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('auth_token')?.value;

    if (!token) {
      return null;
    }

    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';
    const response = await fetch(`${API_BASE_URL}/api/agents/${agentId}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      cache: 'no-store',
    });

    if (!response.ok) {
      // If 404 or 403, agent not found or not accessible
      if (response.status === 404 || response.status === 403) {
        return null;
      }
      // For other errors, still return null but log for debugging
      console.error(`Failed to fetch agent: ${response.status} ${response.statusText}`);
      return null;
    }

    const agent: Agent = await response.json();
    return agent;
  } catch (error) {
    // Network errors or other fetch errors
    console.error('Error fetching agent:', error);
    return null;
  }
}

export default async function EditAgentPage({ params }: PageProps) {
  const user = await getUser();
  const userDetails = await getUserDetails();

  if (!user) {
    redirect('/signin');
  }

  // Fetch agent data
  const resolvedParams = await params;
  const agent = await getAgent(resolvedParams.id);

  if (!agent) {
    redirect('/agents');
  }

  // Verify ownership - users can only edit their own agents
  if (agent.user_id !== user.id) {
    redirect('/agents');
  }

  return <EditAgent user={user} userDetails={userDetails} agent={agent} />;
}

