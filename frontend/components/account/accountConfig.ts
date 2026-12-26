export interface FutureProfileField {
  key: string;
  label: string;
  placeholder: string;
  status: string;
}

export interface PermissionDefinition {
  key: string;
  title: string;
  description: string;
  defaultEnabled: boolean;
  comingSoon?: boolean;
}

export const PERMISSIONS_STORAGE_KEY = "tokenlessai.permissions.v1";

/** Extensible list of upcoming profile fields displayed alongside active identity details. */
export const FUTURE_PROFILE_FIELDS: FutureProfileField[] = [
  { key: "bio", label: "Bio", placeholder: "Not added yet", status: "Planned" },
  { key: "timezone", label: "Timezone", placeholder: "Uses device default", status: "Planned" },
  { key: "language", label: "Preferred language", placeholder: "English (default)", status: "Planned" },
  { key: "voiceProfile", label: "Voice profile", placeholder: "Not enrolled", status: "Coming soon" },
];

/** Extensible permission registry — add new permission entries here as features ship. */
export const PERMISSION_ITEMS: PermissionDefinition[] = [
  {
    key: "allowToolExecution",
    title: "Allow MCP tool execution",
    description: "Permit TokenlessAI to run connected Model Context Protocol tools on your behalf.",
    defaultEnabled: true,
  },
  {
    key: "confirmExternalActions",
    title: "Ask before external actions",
    description: "Require your confirmation before tools write data, run commands, or call third-party APIs.",
    defaultEnabled: true,
  },
  {
    key: "showSessionTimestamps",
    title: "Show session refresh activity",
    description: "Display automatic 5-minute token renewal timestamps in your profile and account views.",
    defaultEnabled: true,
  },
  {
    key: "voiceAuthentication",
    title: "Microphone access for voice sign-in",
    description: "Reserved for upcoming hands-free voice verification. No audio is recorded today.",
    defaultEnabled: false,
    comingSoon: true,
  },
];

export function buildDefaultPermissions(): Record<string, boolean> {
  return Object.fromEntries(PERMISSION_ITEMS.map((item) => [item.key, item.defaultEnabled]));
}
