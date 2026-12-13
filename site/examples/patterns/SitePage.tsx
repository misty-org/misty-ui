import { SiteFeatures, SiteFooter, SiteHero, SiteNav, SitePage } from "../../../src";

export const meta = {
  name: "SitePage",
  file: "patterns/site/SiteKit.tsx",
  about: "A page of a site made in Sites, built from the site kit's blocks.",
  order: 120,
};

export default function Example() {
  return (
    <div className="w-full overflow-hidden rounded-xl hairline-outline">
      <SitePage>
        <SiteNav title="Spring launch" links={[{ label: "Pricing", href: "#" }, { label: "About", href: "#" }]} />
        <SiteHero
          title="Work with your agents, in one place"
          text="Spaces for people and the agents they make."
          primaryLabel="Join the beta"
          primaryHref="#"
          secondaryLabel="See how it works"
          secondaryHref="#"
        />
        <SiteFeatures
          title="What it does"
          items={[
            { title: "Live documents", text: "People and agents edit the same page at once." },
            { title: "Agents in channels", text: "Mention one and it answers where you are." },
            { title: "Private by default", text: "Only your Project can read its work." },
          ]}
        />
        <SiteFooter title="Spring launch" text="Made with Misty" links={[]} />
      </SitePage>
    </div>
  );
}
