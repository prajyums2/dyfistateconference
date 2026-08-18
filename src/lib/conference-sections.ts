export interface ConferenceSectionLink {
  l: string
  h: string
  d: string
}

export interface ConferenceSection {
  type: string
  title: string
  subtitle: string
  accent: string
  links: ConferenceSectionLink[]
}

// Maps a section id to the conference committee type that owns it.
// Committee members see ONLY the sections whose type they belong to.
export const SECTION_TO_COMMITTEE: Record<string, string> = {
  presidium: "presidium",
  "upper-house": "upper",
  credentials: "credential",
  minutes: "minutes",
  prameyam: "prameyam",
  "public-discussion": "upper",
  registration: "registration",
}

export function conferenceSections(id: string): ConferenceSection[] {
  return [
    {
      type: "presidium",
      title: "Presidium",
      subtitle: "Controls the conference — agenda, floor & delegates",
      accent: "border-red-200 dark:border-red-800",
      links: [
        { l: "Agenda Control", h: `/admin/conferences/${id}/stage-control`, d: "Guide through agenda stages & drive live agenda" },
        { l: "Presidium", h: `/admin/conferences/${id}/presidium`, d: "Floor queue, speech timer & resolution triage" },
        { l: "Delegates", h: `/admin/conferences/${id}/delegates`, d: "Registration & credentials" },
        { l: "Agenda Planner", h: `/admin/conferences/${id}/agenda`, d: "Schedule builder for all sessions" },
        { l: "Conference Committees", h: `/admin/conferences/${id}/conference-committees`, d: "Form presidium, credential, motion & minutes committees" },
      ],
    },
    {
      type: "registration",
      title: "Registration Committee",
      subtitle: "Approve/reject delegate applications district-wise",
      accent: "border-teal-200 dark:border-teal-800",
      links: [
        { l: "Registration Committee", h: `/admin/conferences/${id}/registration-committee`, d: "Approve/reject delegate applications district-wise" },
      ],
    },
    {
      type: "credentials",
      title: "Credentials Committee",
      subtitle: "Verify delegates & report on attendance",
      accent: "border-blue-200 dark:border-blue-800",
      links: [
        { l: "Credentials Report", h: `/admin/conferences/${id}/credentials`, d: "Delegate data tallies" },
        { l: "Credential Emails", h: `/admin/conferences/${id}/credential-emails`, d: "Generate delegate login credentials for emailing" },
      ],
    },
    {
      type: "minutes",
      title: "Minutes Committee",
      subtitle: "Record conference proceedings",
      accent: "border-green-200 dark:border-green-800",
      links: [
        { l: "Minutes", h: `/admin/conferences/${id}/minutes`, d: "Conference proceedings" },
      ],
    },
    {
      type: "prameyam",
      title: "Prameyam (Motion) Committee",
      subtitle: "Draft, present & amend resolutions",
      accent: "border-amber-200 dark:border-amber-800",
      links: [
        { l: "Prameyam (Motions)", h: `/admin/conferences/${id}/motions-workflow`, d: "Draft -> present -> amend -> decide" },
      ],
    },
    {
      type: "upper-house",
      title: "Upper House",
      subtitle: "Public discussion & delegate speeches",
      accent: "border-purple-200 dark:border-purple-800",
      links: [
        { l: "Public Discussion", h: `/admin/conferences/${id}/public-discussion`, d: "Delegate speeches on reports" },
      ],
    },
    {
      type: "logistics",
      title: "Logistics & Setup",
      subtitle: "Meals, committees & offline tools",
      accent: "border-neutral-200 dark:border-neutral-700",
      links: [
        { l: "Meal Logistics", h: `/admin/conferences/${id}/meals`, d: "Time-slotted meals" },
        { l: "Committees", h: `/admin/conferences/${id}/committees`, d: "Committee config" },
        { l: "Sabha Box", h: `/admin/conferences/${id}/sabha-box`, d: "Offline mode, data sync & setup guide" },
        { l: "Notices", h: `/admin/conferences/${id}/notices`, d: "Post notices for delegates (super admin)" },
        { l: "Settings", h: `/admin/conferences/${id}/settings`, d: "Conference settings" },
      ],
    },
  ]
}