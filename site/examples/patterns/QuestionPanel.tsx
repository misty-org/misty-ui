import React from "react";
import { Button, ChoiceList, QuestionPanel } from "../../../desktop/src";

export const meta = {
  name: "QuestionPanel",
  file: "patterns/QuestionPanel.tsx",
  about: "",
  wide: false,
  order: 12,
};

function QuestionDemo() {
  const [pick, setPick] = React.useState(["notes"]);
  return (
    <QuestionPanel
      label="Question from the agent"
      title="Which folder should I work in?"
      actions={
        <>
          <Button variant="primary">Answer</Button>
          <Button variant="quiet">Skip</Button>
        </>
      }
    >
      <ChoiceList
        label="Folder"
        selected={pick}
        onSelect={(value) => setPick([value])}
        options={[
          { value: "notes", label: "Launch notes" },
          { value: "budget", label: "Budget" },
        ]}
      />
    </QuestionPanel>
  );
}

export default function Example() {
  return <QuestionDemo />;
}
