// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useRibbonPanel } from "../src/ribbon_tabs_wiring";

import { useT } from "../src/localize";
import { localizeShortcutText } from "../src/shortcut_labels";
import { RibbonButton } from "./kit/RibbonControl";
import { ReviewDisplayButton } from "./ReviewDisplayButton";

interface ReviewButtonProps {
  id: string;
  icon: string;
  titleKey: string;
  labelKey: string;
  textKey?: string;
  big?: boolean;
  pressed?: boolean;
  disabled?: boolean;
  hidden?: boolean;
  haspopup?: "dialog";
  tipDetail?: boolean;
}

/** One button of the Review band, rendered from `controlSlice` under its id (`ribbon_surface.ts` reflects it); the
 *  module that owns its command still wires it. */
function ReviewButton({ id, icon, titleKey, labelKey, textKey, big = false, pressed, disabled = true, hidden, haspopup, tipDetail = false }: ReviewButtonProps) {
  const { t } = useT();
  const title = localizeShortcutText(t(titleKey));
  return (
    <RibbonButton
      id={id}
      type="button"
      className={big ? "fmt fmt-big" : "fmt"}
      title={title}
      data-enabled-title={title}
      aria-label={t(labelKey)}
      aria-haspopup={haspopup}
      aria-pressed={pressed}
      data-tip-detail={tipDetail ? "" : undefined}
      disabled={disabled}
      hidden={hidden}
    >
      <span className="ms" aria-hidden="true">
        {icon}
      </span>
      {textKey ? <span className="fmt-big-label">{t(textKey)}</span> : null}
    </RibbonButton>
  );
}

/** `editor.html` line 1452: the Review band. */
export function PanelReview() {
  const ribbonPanel = useRibbonPanel("review");
  const { t } = useT();
  return (
    <div id="panelReview" className="ribbon-panel" data-panel="review" role="tabpanel" aria-labelledby="tabReview" {...ribbonPanel}>
      <div className="rgroup">
        <div className="rgroup-ctl">
          <ReviewButton id="reviewTrackBtn" big icon="track_changes" titleKey="panelReview.trackChanges.title" labelKey="panelReview.trackChanges.label" textKey="reviewTrackBtn.trackChanges" pressed={false} tipDetail />
          <ReviewButton id="reviewShowChangesBtn" icon="visibility" titleKey="panelReview.showTrackedChangesDocument.title" labelKey="panelReview.showChanges.label" pressed={false} />
          <ReviewDisplayButton />
        </div>
        <span className="rgroup-label">{t("panelReview.tracking")}</span>
      </div>
      <div className="rgroup">
        <div className="rgroup-ctl">
          <ReviewButton id="reviewPrevBtn" icon="navigate_before" titleKey="panelReview.previousCommentChange.title" labelKey="panelReview.previousCommentChange.label" />
          <ReviewButton id="reviewNextBtn" icon="navigate_next" titleKey="panelReview.nextCommentChange.title" labelKey="panelReview.nextCommentChange.label" />
          <span className="rgroup-mini-divider" aria-hidden="true" />
          <ReviewButton id="reviewAcceptBtn" big icon="check" titleKey="panelReview.acceptChangeAtCursor.title" labelKey="panelReview.acceptChange.label" textKey="reviewAcceptBtn.accept" />
          <ReviewButton id="reviewRejectBtn" big icon="close" titleKey="panelReview.rejectChangeAtCursor.title" labelKey="panelReview.rejectChange.label" textKey="reviewRejectBtn.reject" />
          <span className="rgroup-mini-divider" aria-hidden="true" />
          <ReviewButton id="reviewAcceptAllBtn" icon="done_all" titleKey="panelReview.acceptAllChanges.title" labelKey="panelReview.acceptAllChanges.label" />
          <ReviewButton id="reviewRejectAllBtn" icon="remove_done" titleKey="panelReview.rejectAllChanges.title" labelKey="panelReview.rejectAllChanges.label" />
        </div>
        <span className="rgroup-label">{t("panelReview.changes")}</span>
      </div>
      <div className="rgroup">
        <div className="rgroup-ctl">
          <ReviewButton id="reviewCommentBtn" icon="add_comment" titleKey="panelReview.addCommentSelection.title" labelKey="panelReview.addComment.label" />
          <ReviewButton id="reviewPanelBtn" icon="rate_review" titleKey="panelReview.toggleCommentsSuggestions.title" labelKey="panelReview.toggleCommentsSuggestions.label" pressed={false} />
          <span className="rgroup-mini-divider" aria-hidden="true" />
          <ReviewButton id="reviewResolveBtn" icon="check_circle" titleKey="panelReview.resolveComment.title" labelKey="panelReview.resolveComment.label" />
          <ReviewButton id="reviewDeleteBtn" icon="delete" titleKey="panelReview.deleteComment.title" labelKey="panelReview.deleteComment.label" />
        </div>
        <span className="rgroup-label">{t("panelReview.comments")}</span>
      </div>
      <div className="rgroup" data-group="proofing">
        <div className="rgroup-ctl">
          <ReviewButton id="reviewSpellCheckBtn" big icon="spellcheck" titleKey="panelReview.checkSpellingAsYou.title" labelKey="panelReview.spellCheck.label" textKey="settingsPanel.spelling" pressed={false} disabled={false} />
          <ReviewButton id="reviewGrammarCheckBtn" big icon="grading" titleKey="panelReview.checkGrammarAsYou.title" labelKey="panelReview.grammarCheck.label" textKey="reviewGrammarCheckBtn.grammar" pressed={false} disabled={false} />
          <ReviewButton id="reviewSmartQuotesBtn" icon="format_quote" titleKey="panelReview.replaceStraightQuotesTypographic.title" labelKey="panelReview.smartQuotes.label" pressed={false} disabled={false} />
          <ReviewButton id="reviewProofLanguagesBtn" icon="language" titleKey="panelReview.proofingLanguages.title" labelKey="panelReview.proofingLanguages.label" haspopup="dialog" disabled={false} />
          <ReviewButton id="reviewWordCountBtn" icon="match_word" titleKey="panelReview.wordCount.title" labelKey="panelReview.wordCount.label" haspopup="dialog" />
          <ReviewButton id="reviewA11yCheckBtn" icon="accessibility_new" titleKey="panelReview.checkAccessibility.title" labelKey="panelReview.checkAccessibility.label" haspopup="dialog" />
        </div>
        <span className="rgroup-label">{t("panelReview.proofing")}</span>
      </div>
      <div className="rgroup" data-group="review-compare">
        <div className="rgroup-ctl">
          <ReviewButton id="reviewCompareBtn" icon="difference" titleKey="panelReview.compareDocuments.title" labelKey="panelReview.compare.label" pressed={false} />
        </div>
        <span className="rgroup-label">{t("panelReview.compare")}</span>
      </div>
      <div className="rgroup" data-group="review-protect">
        <div className="rgroup-ctl">
          <ReviewButton id="reviewProtectBtn" icon="lock" titleKey="protect.tip" labelKey="panelReview.restrictEditing.label" haspopup="dialog" pressed={false} />
          <ReviewButton id="reviewManageAccessBtn" icon="manage_accounts" titleKey="rights.tip" labelKey="panelReview.manageAccess.label" haspopup="dialog" hidden />
        </div>
        <span className="rgroup-label">{t("panelReview.protect")}</span>
      </div>
    </div>
  );
}
