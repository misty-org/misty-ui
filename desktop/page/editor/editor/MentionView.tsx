// SPDX-License-Identifier: Apache-2.0

import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { useEffect, useState } from "react";
import { readableOn } from "../lib/color";
import { peopleChanged, peopleRef } from "../lib/people";

function initialsOf(name: string) {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}

export function createMentionView(colorFor: (id: string) => string) {
  return function MentionView({ node, editor }: NodeViewProps) {
    const [, setTick] = useState(0);
    useEffect(() => {
      const bump = () => setTick((t) => t + 1);
      let sub = peopleRef.current?.subscribe(bump);
      const off = peopleChanged.subscribe(() => {
        sub?.();
        sub = peopleRef.current?.subscribe(bump);
        bump();
      });
      return () => {
        sub?.();
        off();
      };
    }, []);

    const id = String(node.attrs.id ?? "");
    const people = peopleRef.current;
    const v = people
      ? people.get(id, node.attrs.label)
      : { id, name: String(node.attrs.label ?? id), color: colorFor(id), avatar: undefined, deactivated: false };
    const name = v.name;
    const initials = people ? people.initialsOf(id, name) : initialsOf(name);

    return (
      <NodeViewWrapper
        as="span"
        className={`mention${v.deactivated ? " former" : ""}`}
        data-type="mention"
        data-id={id}
        data-person-id={id}
        tabIndex={editor.isEditable ? undefined : 0}
      >
        <span
          className="av"
          aria-hidden="true"
          style={{ background: v.color, color: readableOn(v.color) }}
        >
          {v.avatar ? <img src={v.avatar} alt="" /> : initials}
        </span>
        <span className="mn" aria-label={v.deactivated ? `${name}, no longer has access` : undefined}>
          {name}
        </span>
        {v.deactivated ? <span className="mn-note">No longer has access</span> : null}
      </NodeViewWrapper>
    );
  };
}
