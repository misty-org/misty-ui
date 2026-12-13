// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { compatFindingsLocal, compatFindingsSlice, type FindingGroupView, type FindingRowView } from "../src/compat_findings";
import { useModal, useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";

const ID = "compatibilityFindingsDialog";

function FindingList({ rows, featureId }: { rows: readonly FindingRowView[]; featureId: string }) {
  return (
    <ul className="findings-list">
      {rows.map((row, index) => (
        <li key={index} className="findings-row" data-feature={row.feature} data-uncatalogued={row.uncatalogued ? "true" : undefined}>
          <span className="findings-name">{row.text}</span>
          <span className="findings-count">{row.count}</span>
          {row.where !== null ? <span className="findings-where">{row.where}</span> : null}
          <code className="findings-feature" title={featureId}>
            {row.feature}
          </code>
        </li>
      ))}
    </ul>
  );
}

/** Word's own bookkeeping for one kind group: a real disclosure, collapsed
 *  until asked, naming its count on the button so a reader knows what is
 *  behind it before opening it. */
function Bookkeeping({ group, featureId, label, note }: { group: FindingGroupView; featureId: string; label: string; note: string }) {
  const scope = useScope();
  const open = useSlice(compatFindingsSlice, (state) => state.expanded.includes(group.id));
  const panelId = `${ID}Bookkeeping-${group.id}`;
  const toggle = () =>
    compatFindingsSlice.set(scope, (state) => ({
      expanded: state.expanded.includes(group.id) ? state.expanded.filter((id) => id !== group.id) : [...state.expanded, group.id],
    }));
  return (
    <div className="findings-bookkeeping">
      <button type="button" className="findings-disclosure" aria-controls={panelId} aria-expanded={open} onClick={toggle}>
        <span className="ms" aria-hidden="true">
          {open ? "expand_more" : "chevron_right"}
        </span>
        <span className="findings-disclosure-label">{label}</span> <span className="findings-bookkeeping-total">{group.bookkeeping!.total}</span>
      </button>
      <div className="findings-bookkeeping-panel" id={panelId} hidden={!open}>
        <p className="findings-note">{note}</p>
        <FindingList rows={group.bookkeeping!.rows} featureId={featureId} />
      </div>
    </div>
  );
}

/** The compatibility findings dialog (`compat_findings.ts`), which upstream builds in script and appends to the
 *  body; its words come from `compatFindingsSlice`, written at open. */
export function CompatibilityFindingsDialog() {
  const scope = useScope();
  const overlay = useModalOverlay("compatFindings");
  const modal = useModal("compatFindings");
  const done = useElementRef<HTMLButtonElement>(`${ID}Done`);
  const s = useSlice(compatFindingsSlice, (state) => state);
  return (
    <div id={ID} className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby={`${ID}Title`} aria-describedby={`${ID}Intro`} {...overlay}>
      <section className="dialog-card findings-dialog">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id={`${ID}Title`}>{s.title}</h2>
              <p id={`${ID}Description`} />
            </div>
          </div>
          <button id={`${ID}Close`} type="button" className="dialog-close" aria-label={s.closeLabel || undefined} title={s.close || undefined} onClick={() => modal.close()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div id={`${ID}Body`} className="dialog-body findings-body">
          <p className="findings-note findings-intro" id={`${ID}Intro`}>
            {s.intro}
          </p>
          {s.pdf ? (
            <section className="findings-group findings-pdf" data-kind={s.pdf.kind}>
              <h3 className="findings-group-title">{s.pdf.title}</h3>
              <ul className="findings-pdf-facts">
                {s.pdf.facts.map((fact) => (
                  <li key={fact.fact} data-fact={fact.fact}>
                    {fact.text}
                  </li>
                ))}
              </ul>
              {s.pdf.none !== null ? <p className="findings-note">{s.pdf.none}</p> : null}
            </section>
          ) : null}
          {s.ocr ? (
            <section className="findings-group findings-ocr" data-kind="pdfOcr">
              <h3 className="findings-group-title">{s.ocr.title}</h3>
              <p className="findings-note" data-state={s.ocr.state}>
                {s.ocr.text}
              </p>
            </section>
          ) : null}
          {s.onlyBookkeeping !== null ? <p className="findings-note findings-only-bookkeeping">{s.onlyBookkeeping}</p> : null}
          {s.groups.map((group) => (
            <section key={group.id} className="findings-group" data-kind={group.id}>
              <h3 className="findings-group-title">
                {group.title}
                {group.total !== null ? (
                  <>
                    {" "}
                    <span className="findings-total">{group.total}</span>
                  </>
                ) : null}
              </h3>
              {group.rows.length > 0 ? <FindingList rows={group.rows} featureId={s.featureId} /> : null}
              {group.bookkeeping ? <Bookkeeping group={group} featureId={s.featureId} label={s.bookkeepingLabel} note={s.bookkeepingNote} /> : null}
            </section>
          ))}
        </div>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            {/* The PDF commands, as buttons, when the dialog summarises a PDF
                (`pdf_commands.mjs`): filled at render, empty otherwise. */}
            <div id={`${ID}Actions`} className="findings-actions">
              {s.actions.map((action) => (
                <button key={action.id} type="button" className="dialog-button" data-action={action.id} disabled={!action.enabled} title={action.reason ?? undefined} onClick={() => compatFindingsLocal(scope).runAction?.(action.id)}>
                  {action.label}
                </button>
              ))}
            </div>
            <button ref={done} id={`${ID}Done`} type="button" className="dialog-button dialog-button-primary" onClick={() => modal.close()}>
              {s.close}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
