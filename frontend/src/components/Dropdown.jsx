import { useState, useRef, useEffect } from "react";
import "../styles/Dropdown.css";

const Dropdown = ({ options, value, onChange, placeholder = "Select..." }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selected = options.find((o) => o.value === value);

  return (
    <div className="customDropdown" ref={ref}>
      <button
        type="button"
        className={`customDropdown__trigger ${open ? "customDropdown__trigger--open" : ""}`}
        onClick={() => setOpen((o) => !o)}
      >
        <span>{selected ? selected.label : placeholder}</span>
        <span className="customDropdown__chevron">{open ? "▲" : "▼"}</span>
      </button>

      {open && (
        <div className="customDropdown__menu">
          {options.map((opt) => (
            <button
              type="button"
              key={opt.value}
              className={`customDropdown__option ${opt.value === value ? "customDropdown__option--selected" : ""}`}
              onClick={() => {
                onChange(opt.value);
                setOpen(false);
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default Dropdown;