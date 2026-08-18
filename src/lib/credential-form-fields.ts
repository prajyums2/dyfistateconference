export interface CredentialField {
  section: string
  label: string
  key: string
  type: "text" | "number" | "tel" | "email" | "select" | "date" | "textarea" | "yesno" | "checkbox"
  required: boolean
  options?: string[]
  placeholder?: string
}

export const KERALA_DISTRICTS = [
  "Thiruvananthapuram",
  "Kollam",
  "Pathanamthitta",
  "Alappuzha",
  "Kottayam",
  "Idukki",
  "Ernakulam",
  "Thrissur",
  "Palakkad",
  "Malappuram",
  "Kozhikode",
  "Wayanad",
  "Kannur",
  "Kasaragod",
]

// Canonical delegate credentials form — Malayalam labels, grouped into sections
// so the public form can render a tabbed/step experience instead of one long page.
// This is the EXACT approved field set (25 fields, all required).
export const MALAYALAM_CREDENTIAL_FIELDS: CredentialField[] = [
  // അടിസ്ഥാന വിവരങ്ങൾ
  { section: "അടിസ്ഥാന വിവരങ്ങൾ", label: "പേര്", key: "fullName", type: "text", required: true, placeholder: "പൂർണ്ണമായ പേർ" },
  { section: "അടിസ്ഥാന വിവരങ്ങൾ", label: "ജില്ല", key: "district", type: "select", required: true, options: KERALA_DISTRICTS },
  { section: "അടിസ്ഥാന വിവരങ്ങൾ", label: "ഘടകം", key: "unit", type: "text", required: true, placeholder: "യൂണിറ്റ് / സ്ഥാനാർത്ഥി" },
  { section: "അടിസ്ഥാന വിവരങ്ങൾ", label: "സംഘടനയില്‍ വഹിക്കുന്ന സ്ഥാനം?", key: "position", type: "text", required: true, placeholder: "ഉദാ: ജില്ലാ സെക്രട്ടറി" },
  { section: "അടിസ്ഥാന വിവരങ്ങൾ", label: "വാട്‌സ്ആപ്പ് നമ്പർ", key: "whatsapp", type: "tel", required: true, placeholder: "94XXXXXXXXX" },
  { section: "അടിസ്ഥാന വിവരങ്ങൾ", label: "ജനന തീയ്യതി", key: "dob", type: "date", required: true },

  // വ്യക്തിഗത വിവരങ്ങൾ
  { section: "വ്യക്തിഗത വിവരങ്ങൾ", label: "വിദ്യാഭ്യാസം", key: "education", type: "select", required: true, options: ["എസ്.എസ്.എൽ.സി", "പ്ലസ് ടു / വി.എച്ച്.എസ്.ഇ", "ഐ.ടി.ഐ / ഡിപ്ലോമ", "ബിരുദം (UG)", "ബിരുദാനന്തര ബിരുദം (PG)", "ഡോക്ടറേറ്റ്"] },
  { section: "വ്യക്തിഗത വിവരങ്ങൾ", label: "തൊഴിൽ", key: "occupation", type: "text", required: true, placeholder: "ജോലി / പഠനം" },
  { section: "വ്യക്തിഗത വിവരങ്ങൾ", label: "രക്ത ഗ്രൂപ്പ്", key: "bloodGroup", type: "select", required: true, options: ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"] },
  { section: "വ്യക്തിഗത വിവരങ്ങൾ", label: "രക്തം ദാനം ചെയ്തിട്ടുണ്ടോ?", key: "bloodDonated", type: "yesno", required: true },
  { section: "വ്യക്തിഗത വിവരങ്ങൾ", label: "എത്ര തവണ രക്തദാനം ചെയ്തു?", key: "bloodDonatedCount", type: "number", required: true, placeholder: "0" },
  { section: "വ്യക്തിഗത വിവരങ്ങൾ", label: "വിവാഹിതനാണോ?", key: "maritalStatus", type: "yesno", required: true },
  { section: "വ്യക്തിഗത വിവരങ്ങൾ", label: "ജനപ്രതിനിധിയാണോ?", key: "isPublicRepresentative", type: "yesno", required: true },
  { section: "വ്യക്തിഗത വിവരങ്ങൾ", label: "വഹിക്കുന്ന സ്ഥാനം?", key: "publicPosition", type: "text", required: true, placeholder: "ഉദാ: പഞ്ചായത്ത് മെമ്പർ" },
  { section: "വ്യക്തിഗത വിവരങ്ങൾ", label: "യുവധാര വരിക്കാരാണോ?", key: "youthDharanMember", type: "yesno", required: true },

  // സാങ്കേതികവിദ്യയും സോഷ്യൽ മാധ്യമങ്ങളും
  { section: "സാങ്കേതികവിദ്യയും സോഷ്യൽ മാധ്യമങ്ങളും", label: "AI ഉപയോഗിക്കാറുണ്ടോ?", key: "usesAI", type: "yesno", required: true },
  { section: "സാങ്കേതികവിദ്യയും സോഷ്യൽ മാധ്യമങ്ങളും", label: "കൂടുതലായി ഉപയോഗിക്കുന്ന AI ടൂൾ ?", key: "aiTool", type: "text", required: true, placeholder: "ChatGPT, Claude, etc." },
  { section: "സാങ്കേതികവിദ്യയും സോഷ്യൽ മാധ്യമങ്ങളും", label: "ഇടപെടുന്ന സോഷ്യൽ മീഡിയ ഫ്ലാറ്റ്ഫോമുകൾ", key: "socialPlatforms", type: "textarea", required: true, placeholder: "Whatsapp, Instagram, Facebook..." },
  { section: "സാങ്കേതികവിദ്യയും സോഷ്യൽ മാധ്യമങ്ങളും", label: "ഇഷ്ടപ്പെട്ട പുസ്തകം", key: "favoriteBook", type: "text", required: true, placeholder: "പുസ്തകത്തിന്റെ പേർ" },

  // സംഘടനാ പ്രവർത്തനവും അനുഭവവും
  { section: "സംഘടനാ പ്രവർത്തനവും അനുഭവവും", label: "സംഘടന പ്രവർത്തനങ്ങൾക്കിടയിൽ കേസുകൾ ഉണ്ടായിട്ടുണ്ടോ?", key: "orgCases", type: "yesno", required: true },
  { section: "സംഘടനാ പ്രവർത്തനവും അനുഭവവും", label: "നിലവിൽ എത്ര കേസുകൾ ഉണ്ട്?", key: "caseCount", type: "number", required: true, placeholder: "0" },
  { section: "സംഘടനാ പ്രവർത്തനവും അനുഭവവും", label: "ജയിൽവാസം അനുഭവിച്ചിട്ടുണ്ടോ?", key: "jailExperience", type: "yesno", required: true },
  { section: "സംഘടനാ പ്രവർത്തനവും അനുഭവവും", label: "എത്ര നാൾ ?", key: "jailDuration", type: "number", required: true, placeholder: "ഉദാ: 6" },
  { section: "സംഘടനാ പ്രവർത്തനവും അനുഭവവും", label: "സംഘടന പ്രവർത്തനത്തിന്റെ ഭാഗമായി പോലീസ്,ഗുണ്ടാ മർദ്ദനങ്ങൾ ഏറ്റിട്ടുണ്ടോ?", key: "policeRepression", type: "yesno", required: true },
  { section: "സംഘടനാ പ്രവർത്തനവും അനുഭവവും", label: "DYFI പ്രവർത്തനത്തിൽ മറക്കാൻ കഴിയാത്ത അനുഭവം", key: "unmissableExperience", type: "textarea", required: true, placeholder: "പ്രധാനപ്പെട്ട അനുഭവങ്ങൾ..." },
]

export function uniqueSections(fields: CredentialField[]): string[] {
  const seen: string[] = []
  for (const f of fields) if (!seen.includes(f.section)) seen.push(f.section)
  return seen
}
