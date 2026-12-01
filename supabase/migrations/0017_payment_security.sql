-- 0017: payment security.
--  * No payment screenshots are stored any more: the phone reads the screenshot and sends only reference, amount and date.
--  * Every payment reference goes into a ledger (payment_refs). A reference can be used ONCE, ever.
--    A rejected reference is VOIDED: nobody can send it again (duplicate / reused-screenshot protection).
--  * Approve is only possible while a payment is waiting for review (never after a rejection).
--  * Rejecting tells the customer: the reason is saved on the order AND posted in the order chat.
-- Run once in the Supabase SQL editor AFTER 0016. New projects: also append to setup_all.sql.

-- ---------------------------------------------------------------------------------------------------------------
-- 1) ledger of every reference ever submitted
-- ---------------------------------------------------------------------------------------------------------------
create table if not exists public.payment_refs (
  ref         text primary key check (length(ref) between 6 and 40 and ref ~ '^[A-Z0-9]+$'),
  order_id    uuid references public.orders(id) on delete set null,
  customer_id uuid,
  wallet      text,
  amount      numeric(10,2),
  paid_on     date,
  status      text not null default 'pending' check (status in ('pending', 'approved', 'voided')),
  reason      text,
  created_at  timestamptz not null default now(),
  decided_at  timestamptz
);
alter table public.payment_refs enable row level security;
drop policy if exists payref_admin_read on public.payment_refs;
create policy payref_admin_read on public.payment_refs for select to authenticated using (public.is_admin());
revoke all on public.payment_refs from anon, authenticated;
grant select on public.payment_refs to authenticated;          -- admin only (policy above); writes happen only inside the functions below

-- the reference that was rejected last, so the admin and the customer can still see what was voided
alter table public.orders add column if not exists payment_rejected_ref text;

-- bring existing payments into the ledger
insert into public.payment_refs (ref, order_id, customer_id, wallet, amount, paid_on, status, decided_at)
select o.payment_ref, o.id, o.customer_id, o.payment_wallet, o.payment_amount, o.payment_paid_on,
       case when o.payment_status = 'paid' then 'approved' else 'pending' end,
       case when o.payment_status = 'paid' then now() end
  from public.orders o where o.payment_ref is not null
on conflict (ref) do nothing;

-- ---------------------------------------------------------------------------------------------------------------
-- 2) customer sends the payment details (reference, amount, date). The p_path argument is kept only so older app
--    versions still work: it is IGNORED, no screenshot is ever stored.
-- ---------------------------------------------------------------------------------------------------------------
create or replace function public.submit_gcash_payment(p_order uuid, p_ref text, p_amount numeric, p_paid_on date, p_path text default null, p_wallet text default 'GCash')
returns public.orders language plpgsql security definer set search_path = public as $$
declare o public.orders; s public.app_settings; l public.payment_refs; r text := upper(regexp_replace(coalesce(p_ref, ''), '[^A-Za-z0-9]', '', 'g'));
begin
  select * into s from public.app_settings where id = 1;
  if not s.pay_gcash_enabled then raise exception 'Online payment is not available right now'; end if;
  if length(r) < 6 or length(r) > 40 then raise exception 'Enter the reference number from your receipt (at least 6 letters or digits)'; end if;
  if p_paid_on is null or p_paid_on < current_date - 7 or p_paid_on > current_date + 1 then raise exception 'The payment date must be within the last 7 days'; end if;
  select * into o from public.orders where id = p_order and customer_id = auth.uid()
     and payment_status in ('unpaid', 'pending_verification') and status <> 'cancelled' for update;
  if not found then raise exception 'You cannot send a payment for this order'; end if;
  if p_amount is null or p_amount < o.total then raise exception 'The amount sent must be at least the order total'; end if;

  select * into l from public.payment_refs where ref = r for update;
  if found then
    if l.status = 'voided' then raise exception 'This reference number was rejected by the store and can no longer be used. Send the real reference of your payment.'; end if;
    if l.order_id is distinct from p_order or l.status = 'approved' then raise exception 'This reference number was already used. Each payment reference can be used only once.'; end if;
  end if;

  -- sending a different reference while the first is still waiting: the old one is released (it was never reviewed)
  if o.payment_ref is not null and o.payment_ref <> r then delete from public.payment_refs where ref = o.payment_ref and status = 'pending' and order_id = p_order; end if;
  insert into public.payment_refs (ref, order_id, customer_id, wallet, amount, paid_on, status)
       values (r, p_order, auth.uid(), left(coalesce(nullif(trim(p_wallet), ''), 'GCash'), 30), p_amount, p_paid_on, 'pending')
  on conflict (ref) do update set wallet = excluded.wallet, amount = excluded.amount, paid_on = excluded.paid_on;

  -- paying now by e-wallet replaces "cash on delivery": the rider will not collect cash for this order
  update public.orders set payment_method = 'gcash', cash_for = null, payment_wallet = left(coalesce(nullif(trim(p_wallet), ''), 'GCash'), 30),
         payment_ref = r, payment_amount = p_amount, payment_paid_on = p_paid_on,
         payment_status = 'pending_verification', payment_reject_reason = null where id = p_order returning * into o;
  return o;
exception when unique_violation then raise exception 'This reference number was already used. Each payment reference can be used only once.';
end $$;
revoke all on function public.submit_gcash_payment(uuid, text, numeric, date, text, text) from public, anon;
grant execute on function public.submit_gcash_payment(uuid, text, numeric, date, text, text) to authenticated;

-- ---------------------------------------------------------------------------------------------------------------
-- 3) admin approves: only while the payment is waiting for review
-- ---------------------------------------------------------------------------------------------------------------
create or replace function public.approve_payment(p_order uuid)
returns public.orders language plpgsql security definer set search_path = public as $$
declare o public.orders;
begin
  if not public.is_admin() then raise exception 'Only the admin can do this'; end if;
  update public.orders set payment_status = 'paid', payment_reject_reason = null, payment_rejected_ref = null
   where id = p_order and payment_status = 'pending_verification' and payment_ref is not null returning * into o;
  if not found then raise exception 'There is no payment waiting for approval on this order. Ask the customer to send the payment again.'; end if;
  update public.payment_refs set status = 'approved', decided_at = now() where ref = o.payment_ref;
  return o;
end $$;
revoke all on function public.approve_payment(uuid) from public, anon;
grant execute on function public.approve_payment(uuid) to authenticated;

-- ---------------------------------------------------------------------------------------------------------------
-- 4) admin rejects: the reference is VOIDED, the order goes back to Unpaid, the customer is told why (order + chat)
-- ---------------------------------------------------------------------------------------------------------------
create or replace function public.reject_payment(p_order uuid, p_reason text)
returns public.orders language plpgsql security definer set search_path = public as $$
declare o public.orders; old_ref text; why text := left(coalesce(nullif(trim(p_reason), ''), 'Payment could not be verified'), 200);
begin
  if not public.is_admin() then raise exception 'Only the admin can do this'; end if;
  select payment_ref into old_ref from public.orders where id = p_order and payment_status = 'pending_verification';
  update public.orders set payment_status = 'unpaid', payment_ref = null, payment_amount = null, payment_paid_on = null,
         payment_reject_reason = why, payment_rejected_ref = old_ref
   where id = p_order and payment_status = 'pending_verification' returning * into o;
  if not found then raise exception 'No payment is waiting for review on this order'; end if;
  if old_ref is not null then update public.payment_refs set status = 'voided', reason = why, decided_at = now() where ref = old_ref; end if;
  insert into public.messages (customer_id, order_id, sender_role, body)
  values (o.customer_id, o.id, 'admin', left('Payment rejected for order #' || o.code || '. Reason: ' || why
          || case when old_ref is not null then '. Reference ' || old_ref || ' is now void and cannot be used again' else '' end
          || '. Please send your real payment details (reference number, amount and date) from My Orders.', 1000));
  return o;
end $$;
revoke all on function public.reject_payment(uuid, text) from public, anon;
grant execute on function public.reject_payment(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------------------------------------------
-- 5) admin records a payment collected outside the app (cash at the door, or a GCash reference typed by the admin).
--    GCash references go through the same ledger, so a voided or reused reference is refused here too.
-- ---------------------------------------------------------------------------------------------------------------
create or replace function public.record_payment(p_order uuid, p_method text, p_received numeric, p_change numeric, p_ref text default null, p_wallet text default 'GCash', p_paid_on date default null)
returns public.orders language plpgsql security definer set search_path = public as $$
declare o public.orders; l public.payment_refs; r text := upper(regexp_replace(coalesce(p_ref, ''), '[^A-Za-z0-9]', '', 'g'));
begin
  if not public.is_admin() then raise exception 'Only the admin can do this'; end if;
  if p_method not in ('cash', 'gcash') then raise exception 'Unknown payment method'; end if;
  select * into o from public.orders where id = p_order for update;
  if not found then raise exception 'Order not found'; end if;
  if p_method = 'gcash' then
    if length(r) < 6 or length(r) > 40 then raise exception 'Enter the GCash reference number (at least 6 letters or digits).'; end if;
    select * into l from public.payment_refs where ref = r for update;
    if found then
      if l.status = 'voided' then raise exception 'This reference number was rejected before and is void. It cannot be used again.'; end if;
      if l.order_id is distinct from p_order then raise exception 'This reference number was already used on another order.'; end if;
    end if;
    if o.payment_ref is not null and o.payment_ref <> r then update public.payment_refs set status = 'voided', reason = 'Replaced by the admin', decided_at = now() where ref = o.payment_ref; end if;
    insert into public.payment_refs (ref, order_id, customer_id, wallet, amount, paid_on, status, decided_at)
         values (r, p_order, o.customer_id, left(coalesce(nullif(trim(p_wallet), ''), 'GCash'), 30), p_received, coalesce(p_paid_on, current_date), 'approved', now())
    on conflict (ref) do update set status = 'approved', decided_at = now();
    update public.orders set payment_method = 'gcash', payment_status = 'paid', payment_ref = r, payment_wallet = left(coalesce(nullif(trim(p_wallet), ''), 'GCash'), 30),
           payment_paid_on = coalesce(p_paid_on, current_date), payment_amount = p_received, cash_received = null, change_given = null,
           payment_reject_reason = null, payment_rejected_ref = null where id = p_order returning * into o;
  else
    update public.orders set payment_method = 'cash', payment_status = 'paid',
           cash_received = p_received, change_given = p_change, payment_reject_reason = null where id = p_order returning * into o;
  end if;
  return o;
exception when unique_violation then raise exception 'This reference number was already used on another order.';
end $$;
revoke all on function public.record_payment(uuid, text, numeric, numeric, text, text, date) from public, anon;
grant execute on function public.record_payment(uuid, text, numeric, numeric, text, text, date) to authenticated;

-- the old "attach a screenshot" function is switched off: screenshots are no longer stored
create or replace function public.attach_payment_proof(p_order uuid, p_path text)
returns public.orders language plpgsql security definer set search_path = public as $$
begin raise exception 'Payment screenshots are no longer stored. Send the reference number, amount and date instead.'; end $$;

notify pgrst, 'reload schema';
