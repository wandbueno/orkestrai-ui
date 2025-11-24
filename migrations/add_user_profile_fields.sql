-- Migration: Add occupation and bio fields to users table
-- Date: 2025-01-XX
-- Description: Adds occupation and bio fields to the users table for user profile information

-- Add occupation field
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS occupation VARCHAR(255);

-- Add bio field
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS bio TEXT;

-- Add comments for documentation
COMMENT ON COLUMN users.occupation IS 'User''s occupation/job title';
COMMENT ON COLUMN users.bio IS 'User''s bio/about me information';

