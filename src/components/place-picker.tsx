"use client";

import { useEffect, useId, useRef, useState } from "react";
import { findPlaces, type Place } from "@/lib/place";
import { input } from "./desk/fields";

/** A box to type a town or area in, with the places that fit under it. Only a place from the list counts. */
export function PlacePicker({
  value,
  onChange,
  ...props
}: {
  id: string;
  "aria-describedby"?: string;
  value: Place | null;
  onChange: (place: Place | null) => void;
}) {
  const [typed, setTyped] = useState<string | null>(null);
  const [found, setFound] = useState<Place[] | "failed" | null>(null);
  const [active, setActive] = useState(0);
  const box = useRef<HTMLInputElement>(null);
  const list = useId();

  const words = typed?.trim() ?? "";
  const open = !value && words.length >= 2 && found !== null;
  const options = open && Array.isArray(found) ? found : [];

  useEffect(() => {
    box.current?.setCustomValidity(value ? "" : "Type your area, then pick it from the list.");
  }, [value]);

  useEffect(() => {
    if (words.length < 2) return setFound(null);
    let current = true;
    const timer = setTimeout(() => {
      findPlaces(words).then(
        (places) => {
          if (!current) return;
          setFound(places);
          setActive(0);
        },
        () => current && setFound("failed"),
      );
    }, 200);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [words]);

  function pick(place: Place) {
    onChange(place);
    setTyped(null);
  }

  return (
    <div>
      <input
        {...props}
        ref={box}
        required
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={options.length > 0}
        aria-controls={list}
        aria-activedescendant={options[active] ? `${list}-${active}` : undefined}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        maxLength={60}
        placeholder="Such as Osu or Kumasi"
        value={typed ?? value?.label ?? ""}
        onFocus={(event) => event.target.select()}
        onChange={(event) => {
          setTyped(event.target.value);
          if (value) onChange(null);
        }}
        onKeyDown={(event) => {
          if (options.length === 0) return;
          if (event.key === "ArrowDown") setActive((active + 1) % options.length);
          else if (event.key === "ArrowUp") setActive((active + options.length - 1) % options.length);
          else if (event.key === "Enter") pick(options[active]);
          else return;
          event.preventDefault();
        }}
        className={input}
      />
      <ul id={list} role="listbox" aria-label="Places" className={options.length > 0 ? "mt-1.5 divide-y divide-line overflow-hidden rounded-md border border-line" : "hidden"}>
        {options.map((place, index) => (
          <li
            key={place.id}
            id={`${list}-${index}`}
            role="option"
            aria-selected={index === active}
            onClick={() => pick(place)}
            className="flex min-h-12 cursor-pointer items-center px-4 py-2 hover:bg-mist aria-selected:bg-mist"
          >
            {place.label}
          </li>
        ))}
      </ul>
      {open && options.length === 0 && (
        <p role="status" className="mt-1.5 text-sm font-medium">
          {found === "failed" ? "The list did not load. Check your connection and type again." : "Not on the list. Type the nearest bigger area or town."}
        </p>
      )}
    </div>
  );
}
