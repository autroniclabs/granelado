import type { ButtonHTMLAttributes } from "react";
import { buttonClasses, type VarianteBotao } from "./classes";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: VarianteBotao;
  tamanho?: "md" | "lg";
  cheio?: boolean;
};

export function Button({ variante, tamanho, cheio, className, ...rest }: ButtonProps) {
  const classes = `${buttonClasses({ variante, tamanho, cheio })}${className ? ` ${className}` : ""}`;
  return <button {...rest} className={classes} />;
}
