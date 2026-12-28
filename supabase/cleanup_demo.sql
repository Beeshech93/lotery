-- ==============================================================
-- LOTO509 - FULL RESET (Delete ALL Users & Test Data)
-- Keeps only loto_config and the 6 loto_draws.
-- After running this, open the app to register your REAL Admin!
-- ==============================================================

DELETE FROM loto_pos_controls;
DELETE FROM loto_tickets;
DELETE FROM loto_results;
DELETE FROM loto_blocked_numbers;
DELETE FROM loto_users;
