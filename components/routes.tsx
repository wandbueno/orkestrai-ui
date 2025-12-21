// Auth Imports
import { IRoute } from '@/types/types';
import {
  HiOutlineChatBubbleLeftRight,
  HiPencilSquare,
  HiBookOpen,
  HiFolder,
  HiSparkles
} from 'react-icons/hi2';

export const routes: IRoute[] = [
  {
    name: 'Novo Chat',
    path: '/ai-chat',
    icon: (
      <HiPencilSquare className="h-4 w-4 text-inherit" />
    ),
    collapse: false
  },
  {
    name: 'Agentes',
    path: '/agents',
    icon: (
      <HiSparkles className="h-4 w-4 text-inherit" />
    ),
    collapse: false
  },
  {
    name: 'Biblioteca',
    path: '/library',
    icon: (
      <HiBookOpen className="h-4 w-4 text-inherit" />
    ),
    collapse: false
  },
  {
    name: 'Arquivos',
    path: '/files',
    icon: (
      <HiFolder className="h-4 w-4 text-inherit" />
    ),
    collapse: false
  },
  {
    name: 'Chats',
    path: '/ai-chat',
    icon: (
      <HiOutlineChatBubbleLeftRight className="h-4 w-4 text-inherit" />
    ),
    collapse: false,
    isSessionsMenu: true
  }
];
