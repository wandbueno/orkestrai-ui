import { getUser, getUserDetails } from '@/utils/auth/queries';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import LLMAgent from '@/components/dashboard/agents/agent-types/LLMAgent';

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

// Define agent type
interface Agent {
  id: number;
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
  icon?: string | null;
  user_id: number;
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
      console.error(`Failed to fetch agent: ${response.status}`);
      return null;
    }

    const agent: Agent = await response.json();
    return agent;
  } catch (error) {
    console.error('Error fetching agent:', error);
    return null;
  }
}

export default async function AgentPage({ params }: PageProps) {
  const user = await getUser();
  const userDetails = await getUserDetails();

  if (!user) {
    redirect('/signin/password_signin');
  }

  // Fetch agent data
  const resolvedParams = await params;
  const agent = await getAgent(resolvedParams.id);

  if (!agent) {
    redirect('/agents');
  }

  // Route to appropriate agent type component
  switch (agent.agent_type) {
    case 'llm':
      return <LLMAgent user={user} userDetails={userDetails} agent={agent} />;
    
    case 'sequential':
      // TODO: Create SequentialAgent component
      return (
        <div className="flex h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-zinc-950 dark:text-white">
              Sequential Agent
            </h1>
            <p className="mt-2 text-zinc-600 dark:text-zinc-400">
              Em desenvolvimento
            </p>
          </div>
        </div>
      );
    
    case 'loop':
      // TODO: Create LoopAgent component
      return (
        <div className="flex h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-zinc-950 dark:text-white">
              Loop Agent
            </h1>
            <p className="mt-2 text-zinc-600 dark:text-zinc-400">
              Em desenvolvimento
            </p>
          </div>
        </div>
      );
    
    case 'parallel':
      // TODO: Create ParallelAgent component
      return (
        <div className="flex h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-zinc-950 dark:text-white">
              Parallel Agent
            </h1>
            <p className="mt-2 text-zinc-600 dark:text-zinc-400">
              Em desenvolvimento
            </p>
          </div>
        </div>
      );
    
    case 'custom':
      // TODO: Create CustomAgent component
      return (
        <div className="flex h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-zinc-950 dark:text-white">
              Custom Agent
            </h1>
            <p className="mt-2 text-zinc-600 dark:text-zinc-400">
              Em desenvolvimento
            </p>
          </div>
        </div>
      );
    
    default:
      redirect('/agents');
  }
}

