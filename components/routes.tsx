// Auth Imports
import { IRoute } from '@/types/types';
import {
  ChatBubbleLeftIcon,
  PencilSquareIcon,
  BookOpenIcon,
  FolderIcon,
  SparklesIcon,
  Squares2X2Icon
} from '@heroicons/react/24/outline';

export const routes: IRoute[] = [
  {
    name: 'Novo Chat',
    path: '/ai-chat',
    icon: (
      <PencilSquareIcon className="h-4 w-4 text-inherit" />
    ),
    collapse: false
  },
  {
    name: 'Agentes',
    path: '/agents',
    icon: (
      <SparklesIcon className="h-4 w-4 text-inherit" />
    ),
    collapse: false
  },
  {
    name: 'Biblioteca',
    path: '/library',
    icon: (
      <BookOpenIcon className="h-4 w-4 text-inherit" />
    ),
    collapse: false
  },
  {
    name: 'Arquivos',
    path: '/files',
    icon: (
      <FolderIcon className="h-4 w-4 text-inherit" />
    ),
    collapse: false
  },
  {
    name: 'Módulos',
    path: '/modules',
    icon: (
      <Squares2X2Icon className="h-4 w-4 text-inherit" />
    ),
    collapse: false
  },
  {
    name: 'Chats',
    path: '/ai-chat',
    icon: (
      <ChatBubbleLeftIcon className="h-4 w-4 text-inherit" />
    ),
    collapse: false,
    isSessionsMenu: true
  }
];
