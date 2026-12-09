import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from "react";
import { navigate } from "./useScreen";

// Any attribute of a link passes on, its own click aside.
type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "onClick"> & {
  href: string;
  /** The link to the screen shown now. */
  current?: boolean;
  /** Called before a plain click changes screen in place. */
  onNavigate?: () => void;
  children: ReactNode;
};

/** A link to a screen of the site: a plain click changes screen in place; a modified click still opens a tab. */
export function Link({ href, current, onNavigate, children, ...attributes }: LinkProps) {
  function follow(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    onNavigate?.();
    navigate(href);
  }

  return (
    <a {...attributes} href={href} aria-current={current ? "page" : undefined} onClick={follow}>
      {children}
    </a>
  );
}
