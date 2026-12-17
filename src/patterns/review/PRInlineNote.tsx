// From Orca 298e0587, pull-request-page/files/inline-comments.ts and
// conversation/comment-group.tsx. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { MessagesSquare } from "lucide-react";
import { Button } from "../../controls/Button";
import { Text } from "../../display/Text";
import type { PRFileReview, PRLineNote } from "./PRViewedCheckbox";

export function PRInlineNote({
  note,
  review,
}: {
  note: PRLineNote;
  review: PRFileReview;
}) {
  return (
    <div className="grid min-w-0 gap-1">
      <Text size="meta" weight="medium" tone="bright">
        {note.author}
        {note.resolved ? " (resolved)" : ""}
      </Text>
      <Text size="meta" wrap className="whitespace-pre-wrap break-words">
        {note.body}
      </Text>
      {note.threadId &&
        note.threadCursor !== undefined &&
        review.onOpenThread && (
          <div>
            <Button
              variant="quiet"
              size="sm"
              icon={MessagesSquare}
              aria-label={
                "Open thread by " +
                note.author +
                " at " +
                note.path +
                ":" +
                note.line
              }
              disabled={review.loadingComments || !!review.pending}
              onClick={() => review.onOpenThread?.(note)}
            >
              Open thread
            </Button>
          </div>
        )}
    </div>
  );
}
