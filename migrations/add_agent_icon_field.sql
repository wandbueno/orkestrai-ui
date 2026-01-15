-- Migration: Add icon field to agents table
-- Date: 2025-01-XX
-- Description: Adds icon field to the agents table for custom agent icons

-- Add icon field
ALTER TABLE agents 
ADD COLUMN IF NOT EXISTS icon VARCHAR(100);

-- Add comment for documentation
COMMENT ON COLUMN agents.icon IS 'Icon name from @heroicons/react library for the agent';

