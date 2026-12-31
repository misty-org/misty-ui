import { Button, HeroPage, MistyMark } from "../../../desktop/src";

export const meta = { name: "HeroPage", file: "patterns/HeroPage.tsx", about: "", wide: true, order: 23 };

export default function Example() {
  return (
    <div className="h-140 overflow-hidden rounded-lg border border-charcoal-border">
      <HeroPage
        mark={<MistyMark size={72} />}
        title="Welcome to Misty"
        tagline="Build together with AI."
        crew={["engine:claude", "engine:codex", "engine:gemini", "bot:triage"]}
        actions={
          <>
            <Button variant="primary" size="lg">
              Get started
            </Button>
            <Button size="lg">Sign in</Button>
          </>
        }
        legal="By continuing you agree to the terms."
      />
    </div>
  );
}
