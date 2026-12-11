import { useId, type InputHTMLAttributes } from "react";

type FieldProps = { rotulo: string; dica?: string } & InputHTMLAttributes<HTMLInputElement>;

export function Field({ rotulo, dica, id, className, ...rest }: FieldProps) {
  const gerado = useId();
  const campo = id ?? gerado;
  const idDica = dica ? `${campo}-dica` : undefined;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={campo} className="text-sm font-semibold text-chumbo">
        {rotulo}
      </label>
      <input
        {...rest}
        id={campo}
        aria-describedby={idDica}
        className={`min-h-11 w-full rounded-lg border border-chumbo/30 bg-white px-3 text-base text-chumbo-escuro focus-visible:outline-2 focus-visible:outline-laranja${className ? ` ${className}` : ""}`}
      />
      {dica ? (
        <p id={idDica} className="text-xs text-chumbo/70">
          {dica}
        </p>
      ) : null}
    </div>
  );
}
