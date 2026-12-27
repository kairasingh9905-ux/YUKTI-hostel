import type { ReactNode } from "react";

export function Card({
  title,
  description,
  children,
  className = ""
}: {
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`surface-card ${className}`}>
      {title ? <h2 className="text-base font-bold tracking-tight text-slate-900">{title}</h2> : null}
      {description ? <p className="mt-1 text-xs leading-6 text-slate-500">{description}</p> : null}
      <div className={title || description ? "mt-4" : ""}>{children}</div>
    </section>
  );
}
