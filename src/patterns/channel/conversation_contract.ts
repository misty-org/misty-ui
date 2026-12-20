export type ConversationAuthorRole = "human" | "agent" | "bot";

export type ConversationDeliveryState =
  | "draft"
  | "sending"
  | "accepted"
  | "streaming"
  | "needs_input"
  | "sent"
  | "failed"
  | "canceled";

export interface ConversationAuthor {
  role: ConversationAuthorRole;
  id: string;
  userId?: string | null;
  ownerUserId?: string | null;
  name: string;
}

/**
 * Returns `true` ONLY when a message was authored by the viewing human.
 * Authorship is independent of layout. Every sender uses the same left column.
 */
export function isOutgoingConversationMessage(
  author: Pick<ConversationAuthor, "role" | "userId">,
  viewerUserId?: string | null,
): boolean {
  return (
    author.role === "human" &&
    Boolean(viewerUserId) &&
    author.userId === viewerUserId
  );
}
