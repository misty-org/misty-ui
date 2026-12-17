export type WebhookTriggerFilter =
  | { path: string; op: "exists" }
  | { path: string; op: "equals" | "notEquals" | "startsWith"; value: string }
  | { path: string; op: "in"; value: string[] };
export interface WebhookTriggerDraft {
  name: string;
  prompt: string;
  channelId: string;
  deviceId: string;
  enabled: boolean;
  filters: WebhookTriggerFilter[];
  eventTypes?: string[];
  branchFilter?: string;
}
export interface WebhookTriggerRow extends WebhookTriggerDraft {
  id: string;
}
type Choice = { value: string; label: string; disabled?: boolean };
export interface WebhookTriggersProps {
  triggers: readonly WebhookTriggerRow[];
  channels: readonly Choice[];
  devices: readonly Choice[];
  busy?: boolean;
  error?: string;
  signingKeyFor?: string;
  onSave(draft: WebhookTriggerDraft, id?: string): Promise<boolean>;
  onSetEnabled(id: string, enabled: boolean): Promise<boolean>;
  onDelete(id: string): Promise<boolean>;
  onCopyAddress(id: string): Promise<boolean>;
  onCopySigningKey(id: string): Promise<boolean>;
  onDismissSigningKey(id: string): void;
  onRotateKey?(id: string): Promise<boolean>;
  onEditingChange?(editing: boolean): void;
  onRefresh?(): void;
}
