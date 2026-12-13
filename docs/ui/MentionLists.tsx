// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { initialsOf, mentionPickerLocal, mentionPickerSlice, type MentionListView } from "../src/mention_picker";
import { useScope, useSlice } from "../src/scope";

function MentionList({ view }: { view: MentionListView }) {
  const scope = useScope();
  const ref = useRef<HTMLDivElement>(null);
  const { textarea } = view;
  useLayoutEffect(() => {
    const list = ref.current;
    if (list && textarea.nextElementSibling !== list) textarea.insertAdjacentElement("afterend", list);
  });
  return (
    <div ref={ref} id={view.id} className="mention-list" role="listbox" hidden={view.hidden} aria-label={view.label ?? undefined}>
      {view.empty !== null ? <div className="mention-empty">{view.empty}</div> : null}
      {view.people.map((person, n) => (
        <div
          key={`${n}:${person.id}`}
          id={`${view.id}-${n}`}
          className="mention-option"
          role="option"
          aria-selected={n === view.active}
          data-person-id={person.id}
          onMouseDown={(event) => {
            // `mousedown`, not `click`: picking must not blur the composer first.
            event.preventDefault();
            mentionPickerLocal(scope).pick.get(view.id)?.(n);
          }}
        >
          <span className="mention-initials" aria-hidden="true">
            {person.initials ?? initialsOf(person.name)}
          </span>
          <span>{person.name}</span>
        </div>
      ))}
    </div>
  );
}

/** Every comment composer's @mention list (`mention_picker.ts`), each under its composer's text box. */
export function MentionLists() {
  const lists = useSlice(mentionPickerSlice, (state) => state.lists);
  return (
    <>
      {Object.values(lists).map((view) =>
        view.textarea.parentElement ? createPortal(<MentionList view={view} />, view.textarea.parentElement, view.id) : null,
      )}
    </>
  );
}
