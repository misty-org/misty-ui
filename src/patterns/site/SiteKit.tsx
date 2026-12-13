import type { ReactNode } from "react";
import { cn } from "../../class_names";
import { Text } from "../../display/Text";

/**
 * A page of a site made in Misty (Sites), and the frame every site block sits in: one column as wide as
 * the site's content (72rem), on the page's own color, its blocks one under another with room between
 * them. The site's own sizes (its hero and section titles) exist only in these blocks, as the docs'
 * do in DocsLayout. Only for a site's pages and their editor; the app's pages use FramedPage.
 */
export function SitePage({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div data-slot="site-page" className={cn("flex min-h-full w-full flex-col bg-pane text-cream", className)}>
      {children}
    </div>
  );
}

function Inner({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-[72rem] px-8", className)}>{children}</div>;
}

function Action({ label, href, primary }: { label: string; href: string; primary?: boolean }) {
  if (!label) return null;
  return (
    <a
      href={href || "#"}
      className={cn(
        "inline-flex h-10 items-center rounded-md px-4 text-control font-medium no-underline transition-colors",
        primary
          ? "bg-cream-bright text-charcoal-bg hover:bg-cream"
          : "bg-control-hover text-cream hover:bg-control-active",
      )}
    >
      {label}
    </a>
  );
}

/** A site's navigation bar: its name at the start and its pages' links at the end. */
export function SiteNav({ title, links }: { title: string; links: { label: string; href: string }[] }) {
  return (
    <nav data-slot="site-nav" className="border-b border-charcoal-border">
      <Inner className="flex h-16 items-center gap-6">
        <Text size="page" weight="semibold" tone="bright" className="min-w-0 flex-1">
          {title}
        </Text>
        {links.map((link) => (
          <a key={`${link.label}${link.href}`} href={link.href} className="text-control text-cream-muted no-underline hover:text-cream-bright">
            {link.label}
          </a>
        ))}
      </Inner>
    </nav>
  );
}

/** The opening of a page: a large title, a line under it and up to two buttons, centered or set at the start. */
export function SiteHero(props: {
  eyebrow?: string;
  title: string;
  text?: string;
  primaryLabel?: string;
  primaryHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  layout?: "centered" | "start";
}) {
  const centered = props.layout !== "start";
  return (
    <section data-slot="site-hero" className="py-24">
      <Inner className={cn("flex flex-col gap-5", centered ? "items-center text-center" : "items-start")}>
        {props.eyebrow ? (
          <span className="text-meta font-medium text-cream-muted">{props.eyebrow}</span>
        ) : null}
        <h1 className="max-w-[48rem] text-[3rem] leading-[1.08] font-semibold tracking-[-0.02em] text-cream-bright">
          {props.title}
        </h1>
        {props.text ? <p className="max-w-[40rem] text-page leading-relaxed text-cream-muted">{props.text}</p> : null}
        {props.primaryLabel || props.secondaryLabel ? (
          <div className="mt-3 flex flex-wrap gap-3">
            <Action label={props.primaryLabel ?? ""} href={props.primaryHref ?? ""} primary />
            <Action label={props.secondaryLabel ?? ""} href={props.secondaryHref ?? ""} />
          </div>
        ) : null}
      </Inner>
    </section>
  );
}

function SectionHead({ title, text }: { title?: string; text?: string }) {
  if (!title && !text) return null;
  return (
    <div className="mb-10 flex max-w-[40rem] flex-col gap-3">
      {title ? <h2 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.01em] text-cream-bright">{title}</h2> : null}
      {text ? <p className="text-page leading-relaxed text-cream-muted">{text}</p> : null}
    </div>
  );
}

/** A heading and paragraphs of text, set at a readable width. */
export function SiteText({ title, text }: { title?: string; text: string }) {
  return (
    <section data-slot="site-text" className="py-16">
      <Inner>
        <SectionHead title={title} />
        <div className="flex max-w-[44rem] flex-col gap-4">
          {text.split(/\n{2,}/).map((paragraph, index) => (
            <p key={index} className="text-page leading-relaxed text-cream">
              {paragraph}
            </p>
          ))}
        </div>
      </Inner>
    </section>
  );
}

/** Things the product does, as cards three to a row on a wide page. */
export function SiteFeatures({ title, text, items }: { title?: string; text?: string; items: { title: string; text: string }[] }) {
  return (
    <section data-slot="site-features" className="py-16">
      <Inner>
        <SectionHead title={title} text={text} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, index) => (
            <div key={index} className="flex flex-col gap-2 rounded-xl border border-charcoal-border p-6">
              <span className="text-control font-semibold text-cream-bright">{item.title}</span>
              <span className="text-control leading-relaxed text-cream-muted">{item.text}</span>
            </div>
          ))}
        </div>
      </Inner>
    </section>
  );
}

/** Plans side by side, each with its price, what it holds and its button; one may be marked as the pick. */
export function SitePricing(props: {
  title?: string;
  text?: string;
  plans: { name: string; price: string; detail?: string; points?: string; action?: string; href?: string; picked?: boolean }[];
}) {
  return (
    <section data-slot="site-pricing" className="py-16">
      <Inner>
        <SectionHead title={props.title} text={props.text} />
        <div className="grid gap-4 md:grid-cols-3">
          {props.plans.map((plan, index) => (
            <div
              key={index}
              className={cn(
                "flex flex-col gap-4 rounded-xl border p-6",
                plan.picked ? "border-cream-muted bg-charcoal-card" : "border-charcoal-border",
              )}
            >
              <span className="text-control font-semibold text-cream-bright">{plan.name}</span>
              <span className="text-[2rem] leading-none font-semibold text-cream-bright">{plan.price}</span>
              {plan.detail ? <span className="text-meta text-cream-muted">{plan.detail}</span> : null}
              {plan.points ? (
                <ul className="flex flex-col gap-2">
                  {plan.points
                    .split("\n")
                    .filter(Boolean)
                    .map((point, at) => (
                      <li key={at} className="text-control text-cream">
                        {point}
                      </li>
                    ))}
                </ul>
              ) : null}
              <div className="mt-auto pt-2">
                <Action label={plan.action ?? ""} href={plan.href ?? ""} primary={plan.picked} />
              </div>
            </div>
          ))}
        </div>
      </Inner>
    </section>
  );
}

/** A quote and who said it, large and centered. */
export function SiteQuote({ quote, name, role }: { quote: string; name?: string; role?: string }) {
  return (
    <section data-slot="site-quote" className="py-20">
      <Inner className="flex flex-col items-center gap-5 text-center">
        <blockquote className="max-w-[44rem] text-[1.5rem] leading-snug font-medium text-cream-bright">{quote}</blockquote>
        {name ? (
          <span className="text-control text-cream-muted">
            {name}
            {role ? `, ${role}` : ""}
          </span>
        ) : null}
      </Inner>
    </section>
  );
}

/** A picture across the content's width, with an optional caption under it. */
export function SiteImage({ src, alt, caption }: { src: string; alt: string; caption?: string }) {
  return (
    <section data-slot="site-image" className="py-12">
      <Inner className="flex flex-col gap-3">
        {src ? (
          <img src={src} alt={alt} className="w-full rounded-xl border border-charcoal-border object-cover" />
        ) : (
          <div className="grid aspect-[16/7] w-full place-items-center rounded-xl border border-dashed border-charcoal-border-strong text-meta text-cream-muted">
            {alt || "Image"}
          </div>
        )}
        {caption ? <span className="text-center text-meta text-cream-muted">{caption}</span> : null}
      </Inner>
    </section>
  );
}

/** A closing call to act: a title, a line and one button, on a card. */
export function SiteCallToAction({ title, text, label, href }: { title: string; text?: string; label?: string; href?: string }) {
  return (
    <section data-slot="site-cta" className="py-16">
      <Inner>
        <div className="flex flex-col items-center gap-4 rounded-xl bg-charcoal-card px-8 py-14 text-center">
          <h2 className="text-[1.75rem] leading-tight font-semibold text-cream-bright">{title}</h2>
          {text ? <p className="max-w-[36rem] text-page text-cream-muted">{text}</p> : null}
          <Action label={label ?? ""} href={href ?? ""} primary />
        </div>
      </Inner>
    </section>
  );
}

/** The foot of every page: the site's name, a line and its links. */
export function SiteFooter({ title, text, links }: { title: string; text?: string; links: { label: string; href: string }[] }) {
  return (
    <footer data-slot="site-footer" className="mt-auto border-t border-charcoal-border py-10">
      <Inner className="flex flex-wrap items-center gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-control font-semibold text-cream-bright">{title}</span>
          {text ? <span className="text-meta text-cream-muted">{text}</span> : null}
        </div>
        {links.map((link) => (
          <a key={`${link.label}${link.href}`} href={link.href} className="text-meta text-cream-muted no-underline hover:text-cream-bright">
            {link.label}
          </a>
        ))}
      </Inner>
    </footer>
  );
}
