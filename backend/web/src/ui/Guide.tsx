import type { MouseEvent, ReactElement, ReactNode } from "react";

import type { Colour } from "@backend/domain/colour.js";
import { followLink } from "./AppShell.js";
import { SIGNAL_COLOUR } from "./ui.constants.js";

type WithChildren = {
  readonly children: ReactNode;
};

type TitledProps = WithChildren & {
  readonly title: string;
};

/** The pieces the front page's prose is built from. */
export const GuideSection = ({ title, children }: TitledProps): ReactElement => (
  <section className="mt-12">
    <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
    <div className="mt-3 space-y-3 leading-relaxed text-ink-secondary">{children}</div>
  </section>
);

export const GuideTopic = ({ title, children }: TitledProps): ReactElement => (
  <section className="mt-8">
    <h3 className="font-semibold text-ink">{title}</h3>
    <div className="mt-2 space-y-3 leading-relaxed text-ink-secondary">{children}</div>
  </section>
);

export const GuideList = ({ children }: WithChildren): ReactElement => <ul className="list-disc space-y-1 pl-5">{children}</ul>;

export const Strong = ({ children }: WithChildren): ReactElement => <strong className="font-semibold text-ink">{children}</strong>;

export const Keys = ({ children }: WithChildren): ReactElement => (
  <kbd className="rounded border border-border bg-surface-raised px-1.5 py-0.5 font-sans text-sm whitespace-nowrap text-ink">{children}</kbd>
);

type GuideLinkProps = WithChildren & {
  readonly href: string;
  readonly navigate: (href: string) => void;
};

export const GuideLink = ({ href, navigate, children }: GuideLinkProps): ReactElement => {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>): void => followLink(event, navigate);
  return (
    <a href={href} onClick={handleClick} className="font-medium text-ink underline underline-offset-2">
      {children}
    </a>
  );
};

type LightLineProps = WithChildren & {
  readonly colour: Colour;
  readonly name: string;
};

/** One light and what it means, with the Mac app's squircle. */
export const LightLine = ({ colour, name, children }: LightLineProps): ReactElement => (
  <li className="flex items-baseline gap-2.5">
    <span className="hdr-red size-3 shrink-0 translate-y-px rounded-[4px]" style={{ background: SIGNAL_COLOUR[colour] }} />
    <span>
      <Strong>{name}</Strong>: {children}
    </span>
  </li>
);
