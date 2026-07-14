import type { ButtonHTMLAttributes, ReactNode } from "react";

interface Props extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  label: string;
  children: ReactNode;
}

export default function PostActionButton({ label, children, className = "", ...props }: Props) {
  return <button {...props} type="button" className={`post-action-button ${className}`} aria-label={label} data-tooltip={label}>{children}</button>;
}
