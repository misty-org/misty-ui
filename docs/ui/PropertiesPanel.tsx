// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback } from "react";
import { propertiesHooks, propertiesSlice, type MetadataField } from "../src/document_metadata";
import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";

function Fact({ id, field, label, notSet, wide = false }: { id: string; field: MetadataField; label: string; notSet: string; wide?: boolean }) {
  const { t } = useT();
  const value = useSlice(propertiesSlice, (s) => s.readout?.[field]);
  return (
    <div className={wide ? "metadata-fact-wide" : undefined}>
      <dt>{t(label)}</dt>
      <dd id={id} className={value?.empty ? "metadata-empty" : undefined} title={value?.title ?? undefined}>
        {value ? value.text : t(notSet)}
      </dd>
    </div>
  );
}

function EditableField({ id, field, label, wide = false }: { id: string; field: string; label: string; wide?: boolean }) {
  const { t } = useT();
  const scope = useScope();
  const value = useSlice(propertiesSlice, (s) => s.fields[field] ?? "");
  return (
    <label className={wide ? "dialog-field field-wide" : "dialog-field"}>
      {t(label)}
      <input
        ref={useElementRef<HTMLInputElement>(`field:${id}`)}
        id={id}
        type="text"
        maxLength={4096}
        autoComplete="off"
        value={value}
        onChange={(e) => {
          const typed = e.currentTarget.value;
          propertiesSlice.set(scope, (s) => ({ fields: { ...s.fields, [field]: typed } }));
        }}
      />
    </label>
  );
}

/** `editor.html` line 376: Document properties, from `propertiesSlice` (`document_metadata.ts`). The File page
 *  borrows the same element as its Properties pane (`file_pane.ts`). */
export function PropertiesPanel() {
  const { t } = useT();
  const scope = useScope();
  const hooks = propertiesHooks(scope);
  const overlay = useModalOverlay("properties");
  const handOver = useElementRef<HTMLDivElement>("propertiesPanel");
  const overlayRef = overlay.ref;
  const ref = useCallback(
    (element: HTMLDivElement | null) => {
      overlayRef(element);
      handOver(element);
    },
    [overlayRef, handOver],
  );
  const description = useSlice(propertiesSlice, (s) => s.fields.description ?? "");
  const custom = useSlice(propertiesSlice, (s) => s.custom);
  const readout = useSlice(propertiesSlice, (s) => s.readout);
  const type = (key: string, value: string) => propertiesSlice.set(scope, (s) => ({ fields: { ...s.fields, [key]: value } }));
  return (
    <div {...overlay} ref={ref} id="propertiesPanel" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="propertiesTitle" aria-describedby="propertiesDescription">
      <section className="dialog-card dialog-card-wide properties-dialog">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="propertiesTitle">{t("propertiesPanel.documentProperties")}</h2>
              <p id="propertiesDescription">{t("propertiesPanel.documentMetadataUnsupportedExport")}</p>
            </div>
          </div>
          <button id="propertiesClose" type="button" className="dialog-close" title={t("propertiesPanel.close.title")} aria-label={t("propertiesPanel.closeDocumentProperties.label")} onClick={() => hooks.close()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="dialog-body properties-body">
          <div className="properties-grid">
            <EditableField id="propTitle" field="title" label="propertiesPanel.title" wide />{" "}
            <EditableField id="propCreator" field="creator" label="propertiesPanel.createdBy" />{" "}
            <EditableField id="propCategory" field="category" label="propertiesPanel.category" />{" "}
            <EditableField id="propSubject" field="subject" label="propertiesPanel.subject" />{" "}
            <EditableField id="propKeywords" field="keywords" label="propertiesPanel.keywords" />{" "}
            <label className="dialog-field field-wide">
              {t("propertiesPanel.comments")}
              <textarea id="propDescription" maxLength={4096} rows={3} value={description} onChange={(e) => type("description", e.currentTarget.value)} />
            </label>
          </div>{" "}
          <div className="properties-facts">
            <section className="metadata-section" aria-labelledby="fileDetailsTitle">
              <h3 id="fileDetailsTitle">{t("propertiesPanel.fileDetails")}</h3>{" "}
              <dl className="metadata-facts">
                <Fact id="metaCreated" field="created" label="propertiesPanel.created" notSet="propertiesPanel.notSet" />{" "}
                <Fact id="metaModified" field="modified" label="propertiesPanel.lastModified" notSet="propertiesPanel.notSet2" />{" "}
                <Fact id="metaLastModifiedBy" field="lastModifiedBy" label="propertiesPanel.lastModifiedBy" notSet="propertiesPanel.notSet3" />{" "}
                <Fact id="metaLastPrinted" field="lastPrinted" label="propertiesPanel.lastPrinted" notSet="propertiesPanel.notSet4" />{" "}
                <Fact id="metaRevision" field="revision" label="propertiesPanel.revision" notSet="propertiesPanel.notSet5" />{" "}
                <Fact id="metaLanguage" field="language" label="propertiesPanel.language" notSet="propertiesPanel.notSet6" />{" "}
                <Fact id="metaContentStatus" field="contentStatus" label="propertiesPanel.contentStatus" notSet="propertiesPanel.notSet7" />{" "}
                <Fact id="metaVersion" field="version" label="propertiesPanel.version" notSet="propertiesPanel.notSet8" />
              </dl>
            </section>{" "}
            <details className="metadata-disclosure">
              <summary>{t("propertiesPanel.producerSavedStatistics")}</summary>{" "}
              <dl className="metadata-facts metadata-facts-compact">
                <Fact id="metaApplication" field="application" label="propertiesPanel.application" notSet="propertiesPanel.notSet9" />{" "}
                <Fact id="metaAppVersion" field="appVersion" label="propertiesPanel.applicationVersion" notSet="propertiesPanel.notSet10" />{" "}
                <Fact id="metaTemplate" field="template" label="propertiesPanel.template" notSet="propertiesPanel.notSet11" />{" "}
                <Fact id="metaCompany" field="company" label="propertiesPanel.company" notSet="propertiesPanel.notSet12" />{" "}
                <Fact id="metaManager" field="manager" label="propertiesPanel.manager" notSet="propertiesPanel.notSet13" />{" "}
                <Fact id="metaTotalTime" field="totalTime" label="propertiesPanel.totalEditingTime" notSet="propertiesPanel.notSet14" />{" "}
                <Fact id="metaSavedStats" field="savedStats" label="propertiesPanel.producerSavedCounts" notSet="propertiesPanel.notSet15" wide />
              </dl>
            </details>{" "}
            <details id="metaCustomSection" className="metadata-disclosure" hidden={readout === null || custom.length === 0}>
              <summary>{t("metaCustomSection.customProperties")}</summary>{" "}
              <dl id="metaCustomList" className="metadata-facts metadata-facts-compact">
                {custom.map((property, at) => (
                  <div key={at}>
                    <dt>{property.name}</dt>
                    <dd>{property.value}</dd>
                  </div>
                ))}
              </dl>
            </details>
          </div>
        </div>{" "}
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button type="button" id="propertiesCancel" className="dialog-button" onClick={() => hooks.close()}>
              {t("propertiesPanel.cancel")}
            </button>{" "}
            <button type="button" id="propertiesApply" className="dialog-button dialog-button-primary" onClick={() => hooks.apply()}>
              {t("propertiesPanel.apply")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
