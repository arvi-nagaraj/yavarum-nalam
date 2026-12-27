-- Someone just added is called every 2 days until their relative chooses otherwise. Rows that are
-- already there keep their choice, because an empty one may mean "Never".
alter table public.nudges alter column every_days set default 2;
