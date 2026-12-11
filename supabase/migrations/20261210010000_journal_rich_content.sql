alter table public.journal_entries add column content jsonb;

update public.journal_entries entry
set content = jsonb_build_object(
  'type', 'doc',
  'content', coalesce(
    (
      select jsonb_agg(
        case
          when paragraph.nodes is null then jsonb_build_object('type', 'paragraph')
          else jsonb_build_object('type', 'paragraph', 'content', paragraph.nodes)
        end
        order by paragraph.position
      )
      from (
        select
          chunk.position,
          (
            select jsonb_agg(node order by line.position, node_order)
            from regexp_split_to_table(chunk.text, E'\n') with ordinality as line (text, position)
            cross join lateral (
              select jsonb_build_object('type', 'hardBreak') as node, 0 as node_order where line.position > 1
              union all
              select jsonb_build_object('type', 'text', 'text', line.text), 1 where line.text <> ''
            ) as nodes
          ) as nodes
        from regexp_split_to_table(
          regexp_replace(entry.body, E'\r\n?', E'\n', 'g'),
          E'\n[ \t\n]*\n'
        ) with ordinality as chunk (text, position)
        where chunk.text <> ''
      ) as paragraph
    ),
    jsonb_build_array(jsonb_build_object('type', 'paragraph'))
  )
);

alter table public.journal_entries
  alter column content set not null,
  add constraint journal_entries_content_doc check (jsonb_typeof(content) = 'object' and content ->> 'type' = 'doc');
