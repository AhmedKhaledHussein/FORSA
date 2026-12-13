alter table public.opportunities add column if not exists share_image_url text;
alter table public.opportunities add constraint opportunities_share_image_url_https check (share_image_url is null or (share_image_url ~ '^https://[^[:space:]]+$' and length(share_image_url) <= 2048));
