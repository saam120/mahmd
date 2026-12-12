-- فريق كل موقع: مدير المشروع، مهندس المشروع، مسئول العمال، أمين المستودع
-- Each site's team (names only; editable by the general manager through the existing "sites: gm writes" policy).
alter table public.sites
  add column project_manager  text not null default '',
  add column engineer         text not null default '',
  add column labor_supervisor text not null default '',
  add column storekeeper      text not null default '';
