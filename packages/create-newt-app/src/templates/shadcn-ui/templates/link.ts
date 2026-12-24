export default {
  filename: "packages/ui/src/components/link.tsx",
  template: `<% if (frontend === 'vite') { -%>
import { Link as RouterLink, type LinkProps } from "react-router";
<% } else { -%>
import NextLink, { type LinkProps } from "next/link";
<% } -%>
import { type PropsWithChildren } from "react";
import { cn } from "@<%= projectName %>/ui/lib/utils";

export function Link({
  href,
  children,
  className,
  ...rest
<% if (frontend === 'vite') { -%>
}: PropsWithChildren<Omit<LinkProps, "to"> & { href: LinkProps["to"] }>) {
<% } else { -%>
}: PropsWithChildren<LinkProps & { className?: string }>) {
<% } -%>
  return (
<% if (frontend === 'vite') { -%>
    <RouterLink
      to={href}
<% } else { -%>
    <NextLink
      href={href}
<% } -%>
      {...rest}
      className={cn(
        "underline decoration-muted-foreground hover:decoration-foreground transition-colors",
        className
      )}
    >
      {children}
    </<%= frontend === 'vite' ? 'RouterLink' : 'NextLink' %>>
  );
}`,
};
