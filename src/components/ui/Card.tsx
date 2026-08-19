import { HTMLAttributes } from "react";
import clsx from "clsx";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={clsx("rounded-xl bg-slate-800 p-5 shadow-sm ring-1 ring-slate-700", className)}
      {...props}
    />
  );
}
