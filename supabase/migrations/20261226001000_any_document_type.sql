-- Joey can name his own kinds of paper (warranty, punch list, bid), not only the five built-in ones.
-- The type stays a short, printable, one-line label so a bad value cannot be stored.
alter table public.turner_customer_documents
  drop constraint if exists turner_customer_documents_doc_type_check;

alter table public.turner_customer_documents
  add constraint turner_customer_documents_doc_type_check
  check (
    doc_type = btrim(doc_type)
    and char_length(doc_type) between 1 and 40
    and doc_type !~ '[[:cntrl:]]'
  );
