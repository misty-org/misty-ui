"use client";

import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog";
import { OutOfRow } from "../controls/RowContext";
import * as React from "react";

import { Button, type ButtonProps } from "../controls/Button";
import { FooterControls } from "../controls/RowContext";
import { cn } from "../class_names";
import { PageDimmedContext } from "./page_dimmed";
import { OverlaySideProvider } from "./OverlaySide";
import { useTouch } from "../lib/FormFactor";
import { useControllable } from "../lib/controllable";
import { SheetRoot, SheetSurface, type SheetParts } from "./SheetSurface";

const alertSheetParts: SheetParts = {
  Portal: AlertDialogPrimitive.Portal,
  Overlay: AlertDialogPrimitive.Overlay,
  Content: AlertDialogPrimitive.Content,
  Title: AlertDialogPrimitive.Title,
};

const TouchAlertDialog = ({
  open,
  defaultOpen,
  onOpenChange,
  children,
}: React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Root>) => {
  const [isOpen, setOpen] = useControllable(open, defaultOpen ?? false, onOpenChange);
  return (
    <SheetRoot open={isOpen} onOpenChange={setOpen} root={AlertDialogPrimitive.Root}>
      {children}
    </SheetRoot>
  );
};

const AlertDialog = (props: React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Root>) =>
  useTouch() ? <TouchAlertDialog {...props} /> : <AlertDialogPrimitive.Root {...props} />;

const AlertDialogPortal = AlertDialogPrimitive.Portal;

const AlertDialogOverlay = React.forwardRef<
  React.ElementRef<typeof AlertDialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <AlertDialogPrimitive.Overlay
    data-slot="alert-dialog-overlay"
    className={cn(
      "fixed inset-0 layer-blocking-backdrop bg-scrim duration-160",
      "data-[state=open]:animate-in data-[state=closed]:animate-out",
      "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className,
    )}
    {...props}
    ref={ref}
  />
));
AlertDialogOverlay.displayName = AlertDialogPrimitive.Overlay.displayName;

/** sm (384) for a short confirmation, md (512, the default) when it holds more. */
type AlertDialogSize = "sm" | "md";

const alertDialogSizeClass: Record<AlertDialogSize, string> = { sm: "max-w-sm", md: "max-w-lg" };

const AlertDialogContent = React.forwardRef<
  React.ElementRef<typeof AlertDialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Content> & { size?: AlertDialogSize }
>(({ className, size = "md", children, ...props }, ref) => {
  const dimmed = React.useContext(PageDimmedContext);
  const touch = useTouch();
  if (touch) {
    return (
      <SheetSurface
        parts={alertSheetParts}
        dismissible={false}
        blocking
        inset
        contentRef={ref}
        contentProps={{ ...props, "data-size": size }}
      >
        {children}
      </SheetSurface>
    );
  }
  return (
    <AlertDialogPortal>
      {dimmed ? null : <AlertDialogOverlay />}
      <div
        data-slot="alert-dialog-positioner"
        className="pointer-events-none fixed inset-0 layer-blocking-popup flex items-center justify-center pt-[var(--misty-modal-inset-top,0px)]"
      >
        <AlertDialogPrimitive.Content
          ref={ref}
          data-slot="alert-dialog-content"
          data-size={size}
          className={cn(
            "pointer-events-auto relative grid",
            "max-h-[calc(100dvh-var(--spacing)*16-var(--misty-modal-inset-top,0px))] w-[calc(100%-var(--spacing)*8)]",
            alertDialogSizeClass[size],
            "misty-scrollbar-rounded gap-4 overflow-y-auto rounded-2xl border border-charcoal-border bg-charcoal-card p-5",
            "text-body text-cream misty-dialog-motion",
            className,
          )}
          {...props}
        >
          <PageDimmedContext.Provider value>
            <OutOfRow>
              <OverlaySideProvider value={undefined}>{children}</OverlaySideProvider>
            </OutOfRow>
          </PageDimmedContext.Provider>
        </AlertDialogPrimitive.Content>
      </div>
    </AlertDialogPortal>
  );
});
AlertDialogContent.displayName = AlertDialogPrimitive.Content.displayName;

const AlertDialogHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    data-slot="alert-dialog-header"
    className={cn("flex flex-col gap-2 text-left", className)}
    {...props}
  />
);
AlertDialogHeader.displayName = "AlertDialogHeader";

/**
 * Buttons at the end of the dialog, right-aligned: Cancel, then the action. Every button in it is
 * the footer's one size (40.5px), whatever size it asks for.
 */
const AlertDialogFooter = ({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => {
  const touch = useTouch();
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn(
        "flex items-center justify-end gap-2",
        !touch && "-mx-5 border-t border-charcoal-border px-5 pt-3.5",
        touch && "flex-col items-stretch justify-start",
        className,
      )}
      {...props}
    >
      <FooterControls>{children}</FooterControls>
    </div>
  );
};
AlertDialogFooter.displayName = "AlertDialogFooter";

const AlertDialogTitle = React.forwardRef<
  React.ElementRef<typeof AlertDialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <AlertDialogPrimitive.Title
    ref={ref}
    data-slot="alert-dialog-title"
    className={cn("text-title font-semibold text-cream-bright", className)}
    {...props}
  />
));
AlertDialogTitle.displayName = AlertDialogPrimitive.Title.displayName;

const AlertDialogDescription = React.forwardRef<
  React.ElementRef<typeof AlertDialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <AlertDialogPrimitive.Description
    ref={ref}
    data-slot="alert-dialog-description"
    className={cn("text-body text-cream-muted", className)}
    {...props}
  />
));
AlertDialogDescription.displayName = AlertDialogPrimitive.Description.displayName;

type AlertDialogButtonProps = React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Action> & {
  /** `danger` for a delete (ConfirmDeleteDialog already does this); otherwise `primary`. */
  variant?: ButtonProps["variant"];
  /** Working on the click: the button is disabled until it finishes. */
  loading?: boolean;
  /** Every label the button shows, so it keeps one width as its label changes. */
  widthOf?: ButtonProps["widthOf"];
};

/**
 * The dialog's action, at the footer's size (40.5px). A delete uses ConfirmDeleteDialog instead of
 * building one from these parts.
 */
const AlertDialogAction = React.forwardRef<
  React.ElementRef<typeof AlertDialogPrimitive.Action>,
  AlertDialogButtonProps
>(({ className, variant = "primary", loading, disabled, widthOf, children, ...props }, ref) => (
  <AlertDialogPrimitive.Action ref={ref} data-slot="alert-dialog-action" {...props} asChild>
    <Button
      variant={variant}
      size="lg"
      disabled={disabled || loading}
      widthOf={widthOf}
      className={className}
    >
      {children}
    </Button>
  </AlertDialogPrimitive.Action>
));
AlertDialogAction.displayName = AlertDialogPrimitive.Action.displayName;

/** Cancel: a quiet button at the footer's size (40.5px). */
const AlertDialogCancel = React.forwardRef<
  React.ElementRef<typeof AlertDialogPrimitive.Cancel>,
  AlertDialogButtonProps
>(({ className, variant = "quiet", loading, disabled, widthOf, children, ...props }, ref) => (
  <AlertDialogPrimitive.Cancel ref={ref} data-slot="alert-dialog-cancel" {...props} asChild>
    <Button
      variant={variant}
      size="lg"
      disabled={disabled || loading}
      widthOf={widthOf}
      className={className}
    >
      {children}
    </Button>
  </AlertDialogPrimitive.Cancel>
));
AlertDialogCancel.displayName = AlertDialogPrimitive.Cancel.displayName;

export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
};
export type { AlertDialogSize };
