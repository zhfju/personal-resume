interface NavLabelProps {
  label: string;
  emoticon?: string;
  active?: boolean;
}

export function NavLabel({ label, emoticon, active = false }: NavLabelProps) {
  return (
    <span className="inline-flex min-w-0 items-baseline gap-2.5 whitespace-nowrap">
      <span>{label}</span>
      {emoticon && active ? (
        <span aria-hidden="true" className="nav-emoticon nav-emoticon-enter">
          {emoticon}
        </span>
      ) : null}
    </span>
  );
}
