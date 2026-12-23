export type ApprovalDecision =
  "allow_once" | "allow_thread" | "allow_always" | "deny" | "cancel";
export type ApprovalOption = { kind: string; label: string; warning?: string };

function plain(value: unknown, max: number) {
  if (typeof value !== "string") return undefined;
  const text = value
    .slice(0, max + 1)
    .replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu, " ")
    .trim();
  if (text.length <= max) return text || undefined;
  return text.slice(0, max - 3).replace(/[\ud800-\udbff]$/u, "") + "...";
}

// An ACP label is untrusted display text. Keep the meaning and scope of each
// action in Misty's own words. Only the native runner can select an option ID.
export function approvalChoices(
  options: readonly ApprovalOption[] | undefined,
) {
  const from = (kind: string) =>
    Array.isArray(options)
      ? (options.find((option: ApprovalOption) => option?.kind === kind) as
          ApprovalOption | undefined)
      : undefined;
  const once = from("allow_once");
  const standing = from("allow_always");
  const deny = from("reject_once");
  const provider = !!options?.length;
  function choice(
    decision: ApprovalDecision,
    label: string,
    option?: ApprovalOption,
  ) {
    const warning = plain(option?.warning, 512);
    const caption = plain(option?.label, 96);
    const description = [
      caption && caption !== label ? "Provider option " + caption : undefined,
      warning,
    ]
      .filter(Boolean)
      .join(". ");
    return { decision, label, description: description || undefined, warning };
  }
  const primary = [
    ...(!provider || once ? [choice("allow_once", "Allow once", once)] : []),
    ...(!provider || deny ? [choice("deny", "Deny", deny)] : []),
  ];
  const remembered =
    !provider || once
      ? [
          choice("allow_thread", "Allow for this thread", standing),
          choice("allow_always", "Always", standing),
        ]
      : [];
  const extra = [...remembered, choice("cancel", "Cancel")];
  const actions = provider
    ? primary
    : [...primary.slice(0, 1), ...remembered, ...primary.slice(1)];
  const warnings = new Map<string, string[]>();
  for (const c of [...primary, ...remembered]) {
    if (c.warning)
      warnings.set(c.warning, [...(warnings.get(c.warning) ?? []), c.label]);
  }
  return { actions, extra: provider ? extra : [], warnings };
}

export type ApprovalChoices = ReturnType<typeof approvalChoices>;
