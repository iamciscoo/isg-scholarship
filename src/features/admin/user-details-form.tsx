"use client";
import { ActionForm } from "@/components/forms/action-form";
import { Text } from "@/lib/i18n/workspace-text";
import { phoneExample } from "@/lib/validation/phone";
import { CountrySelect } from "@/features/applicants/country-select";
import { saveUserDetails } from "./user-details-actions";

export function UserDetailsForm({
  id,
  firstName,
  lastName,
  email,
  phone,
  nationality,
  residence,
}: {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  nationality: string;
  residence: string;
}) {
  return (
    <section className="workspace-panel">
      <h2>
        <Text>{"Edit details"}</Text>
      </h2>
      <ActionForm action={saveUserDetails} label="Save details">
        <input type="hidden" name="user" value={id} />
        <div className="form-grid">
          <div className="field">
            <label htmlFor="user-first-name">
              <Text>{"First name"}</Text>
            </label>
            <input id="user-first-name" name="firstName" defaultValue={firstName} required maxLength={80} />
          </div>
          <div className="field">
            <label htmlFor="user-last-name">
              <Text>{"Last name"}</Text>
            </label>
            <input id="user-last-name" name="lastName" defaultValue={lastName} required maxLength={80} />
          </div>
          <div className="field">
            <label htmlFor="user-email">
              <Text>{"Email address"}</Text>
            </label>
            <input
              id="user-email"
              name="email"
              type="email"
              defaultValue={email}
              required
              maxLength={254}
              autoComplete="off"
            />
          </div>
          <div className="field">
            <label htmlFor="user-phone">
              <Text>{"Phone / WhatsApp"}</Text>
            </label>
            <input
              id="user-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              defaultValue={phone}
              placeholder={phoneExample}
              required
              maxLength={20}
            />
          </div>
          <div className="field">
            <label htmlFor="user-nationality">
              <Text>{"Nationality"}</Text>
            </label>
            <CountrySelect id="user-nationality" name="nationality" defaultValue={nationality} mode="demonym" />
          </div>
          <div className="field">
            <label htmlFor="user-residence">
              <Text>{"Country of residence"}</Text>
            </label>
            <CountrySelect id="user-residence" name="residence" defaultValue={residence} mode="country" />
          </div>
        </div>
      </ActionForm>
    </section>
  );
}
