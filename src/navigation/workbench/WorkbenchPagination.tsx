// Adapted from Orca task-page/PaginationBar, automations/listing/AutomationsListPanel
// and AutomationListToolbar. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { Text } from "../../display/Text";
import { getPageNumbers } from "./page_numbers";

export function WorkbenchPagination({
  label,
  page,
  pages,
  setIndex,
}: {
  label: string;
  page: number;
  pages: number;
  setIndex: (index: number) => void;
}) {
  return (
    <>
      {pages > 1 && (
        <nav
          aria-label={label + " pages"}
          className="flex flex-wrap items-center justify-center gap-1"
        >
          <IconButton
            label="Previous page"
            disabled={page === 0}
            onClick={() => setIndex(page - 1)}
          >
            <ChevronLeft />
          </IconButton>
          {getPageNumbers(page, pages).map((value, i) =>
            value === "ellipsis" ? (
              <Text key={"gap" + i} tone="muted">
                …
              </Text>
            ) : (
              <Button
                key={value}
                size="sm"
                variant={value === page ? "secondary" : "quiet"}
                aria-current={value === page ? "page" : undefined}
                onClick={() => setIndex(value)}
              >
                {value + 1}
              </Button>
            ),
          )}
          <IconButton
            label="Next page"
            disabled={page === pages - 1}
            onClick={() => setIndex(page + 1)}
          >
            <ChevronRight />
          </IconButton>
        </nav>
      )}
    </>
  );
}
