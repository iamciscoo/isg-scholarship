-- Guard the format at the database, so a WhatsApp link never needs a country guess.
alter table public.profiles add constraint profiles_phone_e164
  check (phone = '' or phone ~ '^\+[1-9][0-9]{7,14}$');
alter table public.eligibility_assessments add constraint eligibility_assessments_phone_e164
  check (phone = '' or phone ~ '^\+[1-9][0-9]{7,14}$');
alter table public.contact_enquiries add constraint contact_enquiries_whatsapp_e164
  check (whatsapp = '' or whatsapp ~ '^\+[1-9][0-9]{7,14}$');
