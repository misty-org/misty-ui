import { Button, ButtonStack } from "../../../desktop/src";

export const meta = {
  name: "ButtonStack",
  file: "controls/ButtonStack.tsx",
  about: "One width down the stack, or equal parts of a row.",
  wide: true,
  order: 5,
};

export default function Example() {
  return (
    <div className="mx-auto grid w-full max-w-90 gap-8">
      <ButtonStack>
        <Button variant="primary" size="lg">
          Get started
        </Button>
        <Button size="lg">Sign in</Button>
      </ButtonStack>
      <ButtonStack row>
        <Button size="lg">Join with an invite</Button>
        <Button variant="primary" size="lg">
          Create Space
        </Button>
      </ButtonStack>
    </div>
  );
}
