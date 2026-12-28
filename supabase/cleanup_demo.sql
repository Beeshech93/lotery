-- ==============================================================
-- LOTO509 - Cleanup Demo Accounts & Test Data
-- Run this in Supabase SQL Editor if demo/test records already exist
-- Keeps ONLY the Admin account ('admin') and draw/config setup
-- ==============================================================

DELETE FROM loto_users
WHERE id IN ('usr_mod_01', 'usr_agent_01', 'usr_agent_02')
   OR username IN ('mod1', 'agent1', 'agent2');

DELETE FROM loto_pos_controls;
DELETE FROM loto_tickets;
DELETE FROM loto_results;
DELETE FROM loto_blocked_numbers;
