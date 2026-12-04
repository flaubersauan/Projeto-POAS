import { FiSearch } from "react-icons/fi";

export default function SearchBar() {
  return(
    <div className="flex min-w-0 w-full max-w-140 items-center gap-1 rounded-full border border-input-border bg-input py-1 pl-2 pr-1 shadow-inner shadow-input-shadow sm:gap-3 sm:pl-4 sm:pr-2">
      <input
        type="text"
        placeholder="Pesquisar"
        className="w-full min-w-0 bg-transparent text-foreground placeholder:text-foreground-muted outline-none"
      />
      <button
        type="button"
        aria-label="Pesquisar"
        className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-xl text-foreground transition-colors hover:bg-input-hover sm:size-9"
      >
        <FiSearch />
      </button>
    </div>
  );
}