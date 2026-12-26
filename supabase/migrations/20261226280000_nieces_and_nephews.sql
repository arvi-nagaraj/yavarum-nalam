-- Adds nieces, nephews, aunts and uncles. As with the others, the word that covers both, such as
-- "aunt_or_uncle", is used until someone says which.

alter table public.nudges
  drop constraint nudges_relation_check,
  add constraint nudges_relation_check check (relation in (
    'mother', 'father', 'parent',
    'son', 'daughter', 'child',
    'grandmother', 'grandfather', 'grandparent',
    'grandson', 'granddaughter', 'grandchild',
    'husband', 'wife', 'spouse',
    'brother', 'sister', 'sibling',
    'aunt', 'uncle', 'aunt_or_uncle',
    'niece', 'nephew', 'niece_or_nephew',
    'mother_in_law', 'father_in_law', 'parent_in_law',
    'son_in_law', 'daughter_in_law', 'child_in_law',
    'brother_in_law', 'sister_in_law', 'sibling_in_law'
  ));

create or replace function private.get_other_side(relation text)
returns text
language sql immutable set search_path = '' as $$
  select case
    when relation in ('mother', 'father', 'parent') then 'child'
    when relation in ('son', 'daughter', 'child') then 'parent'
    when relation in ('grandmother', 'grandfather', 'grandparent') then 'grandchild'
    when relation in ('grandson', 'granddaughter', 'grandchild') then 'grandparent'
    when relation in ('husband', 'wife', 'spouse') then 'spouse'
    when relation in ('brother', 'sister', 'sibling') then 'sibling'
    when relation in ('aunt', 'uncle', 'aunt_or_uncle') then 'niece_or_nephew'
    when relation in ('niece', 'nephew', 'niece_or_nephew') then 'aunt_or_uncle'
    when relation in ('mother_in_law', 'father_in_law', 'parent_in_law') then 'child_in_law'
    when relation in ('son_in_law', 'daughter_in_law', 'child_in_law') then 'parent_in_law'
    when relation in ('brother_in_law', 'sister_in_law', 'sibling_in_law') then 'sibling_in_law'
  end;
$$;
