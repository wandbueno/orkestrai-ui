'use client';

import { createContext } from 'react';

interface OpenContextType {
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

interface SidebarCollapsedContextType {
  isCollapsed: boolean;
  setIsCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
}

type User = {
  id: string;
  email?: string;
  name?: string;
  [key: string]: any;
} | null;

type UserDetails = { [x: string]: any } | null;

interface AgentContextType {
  agent: {
    id: string;
    name: string;
    icon?: string | null;
    model: string;
    use_file_search?: boolean;
    user_id?: string;
  } | null;
  fileSearchProps: {
    selectedStoreIds: number[];
    selectedFileIds: number[];
    onStoreSelectionChange: (storeIds: number[]) => void;
    onFileSelectionChange: (fileIds: number[]) => void;
  } | null;
  configActions?: {
    onConfigToggle: () => void;
    onEdit: () => void;
    onDelete: () => void;
  } | null;
}

export const OpenContext = createContext<OpenContextType>(undefined);
export const UserContext = createContext<User | undefined | null>(undefined);
export const UserDetailsContext = createContext<UserDetails | undefined | null>(
  undefined
);
export const SidebarCollapsedContext = createContext<SidebarCollapsedContextType | undefined>(undefined);
export const AgentContext = createContext<AgentContextType | undefined>(undefined);