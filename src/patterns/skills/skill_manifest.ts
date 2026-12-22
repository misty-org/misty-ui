

export interface ProjectSkillDraft {
  destination: "agents" | "claude";
  name: string;
  description: string;
  instructions: string;
  preview: string;
}

const bytes = (text: string) => new TextEncoder().encode(text).length;

export function projectManifest(
  input: Omit<ProjectSkillDraft, "preview">,
): ProjectSkillDraft | string {
  const name = input.name.trim();
  const description = input.description.trim();
  const instructions = input.instructions.replace(/\r\n?/g, "\n").trim();
  // Skill bundle install contract plus portable directory checks.
  if (
    !/^[a-z0-9][a-z0-9-]{0,63}$/.test(name) ||
    name.includes("--") ||
    name.endsWith("-") ||
    /^(?:prn|nul|aux|con|(?:lpt|com)[0-9])$/.test(name)
  ) {
    return "Choose a name up to 64 characters using lowercase letters and numbers separated by single hyphens. Avoid reserved file names.";
  }
  if (!description || bytes(description) > 1024 || /\p{Cc}/u.test(description))
    return "Enter a single-line description up to 1 KB.";
  if (!instructions || instructions.includes("\0"))
    return "Enter plain-text instructions.";
  const preview =
    "---\nname: " +
    name +
    "\ndescription: " +
    JSON.stringify(description) +
    "\ndisable-model-invocation: true\n---\n\n" +
    instructions +
    "\n";
  if (bytes(preview) > 256 * 1024)
    return "Shorten the instructions to keep the file under 256 KB.";
  return {
    destination: input.destination,
    name,
    description,
    instructions,
    preview,
  };
}
