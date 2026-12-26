"use client";

import { useEffect, useRef } from "react";
import { FieldTick } from "@/components/field-tick";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { btnQuiet } from "@/components/ui";
import { TIMEZONES } from "@/lib/timezones";
import type { Profile } from "@/lib/types";
import { useFormAction } from "@/lib/use-form-action";
import { saveProfile, saveTimezone } from "./actions";

const field = "h-8 w-full rounded-lg border border-line bg-surface px-3 text-sm";

export function SettingsForm({ profile }: { profile: Profile }) {
  const { state, form } = useFormAction(saveProfile);
  const tzRef = useRef<HTMLSelectElement>(null);
  // "UTC" is the database default and means "never chosen"; picking UTC stores its alias Etc/UTC, so the effect below leaves it alone
  const zone = profile.timezone === "UTC" ? "Etc/UTC" : profile.timezone;
  const zones = TIMEZONES.includes(zone) ? TIMEZONES : [zone, ...TIMEZONES];

  // First visit: profile is still UTC but the browser knows better, so save it quietly.
  useEffect(() => {
    const browser = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (profile.timezone === "UTC" && browser && browser !== "UTC") {
      void saveTimezone(browser).then((r) => {
        if (r.ok && tzRef.current) {
          if (![...tzRef.current.options].some((o) => o.value === browser)) tzRef.current.add(new Option(browser, browser));
          tzRef.current.value = browser;
        }
      });
    }
  }, [profile.timezone]);

  const useBrowserZone = () => {
    const found = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const browser = found === "UTC" ? "Etc/UTC" : found;
    if (!tzRef.current || !browser) return;
    if (![...tzRef.current.options].some((o) => o.value === browser)) tzRef.current.add(new Option(browser, browser));
    tzRef.current.value = browser;
  };

  return (
    <form {...form} className="max-w-md space-y-5">
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Full name</span>
        <div className="relative"><input name="full_name" defaultValue={profile.full_name} required maxLength={100} className={`${field} pr-9`} /><FieldTick /></div>
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">GitHub username</span>
        <input name="github_username" defaultValue={profile.github_username ?? ""} maxLength={39} className={field} placeholder="octocat" />
      </label>
      <div className="space-y-1.5">
        <label htmlFor="tz" className="text-sm font-medium">Timezone</label>
        <div className="flex gap-2">
          <select id="tz" ref={tzRef} name="timezone" defaultValue={zone} className={field}>
            {zones.map((z) => <option key={z} value={z}>{z === "Etc/UTC" ? "UTC" : z}</option>)}
          </select>
          <button type="button" onClick={useBrowserZone} className={`${btnQuiet} shrink-0`}>Use browser&apos;s</button>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <SubmitButton>Save</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
