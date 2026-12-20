import { BLOOD_GROUPS, BLOOD_GROUP_LABELS } from "@/lib/lifelink-validation";

export function BloodGroupPicker({ name, defaultValue }: { name: string; defaultValue?: string | undefined }) {
  return (
    <div className="blood-group-options" role="radiogroup" aria-label="Blood group">
      {BLOOD_GROUPS.map((group) => (
        <label className="blood-group-option" key={group}>
          <input type="radio" name={name} value={group} defaultChecked={defaultValue === group} required />
          <span>{BLOOD_GROUP_LABELS[group]}</span>
        </label>
      ))}
    </div>
  );
}

export function UrgencyPicker({ defaultValue = "NORMAL" }: { defaultValue?: string }) {
  return (
    <div className="choice-pills" role="radiogroup" aria-label="Urgency">
      {(["NORMAL", "URGENT", "CRITICAL"] as const).map((value) => (
        <label className={`choice-pill urgency-${value.toLowerCase()}`} key={value}>
          <input type="radio" name="urgency" value={value} defaultChecked={value === defaultValue} />
          <span>{value === "NORMAL" ? "Normal" : value === "URGENT" ? "Urgent" : "Critical"}</span>
        </label>
      ))}
    </div>
  );
}

export function AvailabilityPicker({ defaultValue = "AVAILABLE" }: { defaultValue?: string }) {
  return (
    <div className="choice-pills" role="radiogroup" aria-label="Donor availability">
      {(["AVAILABLE", "UNAVAILABLE"] as const).map((value) => (
        <label className="choice-pill" key={value}>
          <input type="radio" name="availabilityStatus" value={value} defaultChecked={value === defaultValue} />
          <span>{value === "AVAILABLE" ? "Available" : "Not available"}</span>
        </label>
      ))}
    </div>
  );
}