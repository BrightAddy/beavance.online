"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";
import { Photo } from "@/components/photo";
import { explain, uploadPhoto } from "@/lib/seller/database";
import { ErrorLine } from "./fields";

const most = 6;

type Props = {
  owner: string;
  photos: string[];
  /** Takes a function, because several photos can finish uploading at once. */
  onChange: (update: (photos: string[]) => string[]) => void;
  /** Tells the form to wait. */
  onBusy: (busy: boolean) => void;
};

export function PhotoPicker({ owner, photos, onChange, onBusy }: Props) {
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState("");
  const room = most - photos.length - uploading;

  async function add(files: File[]) {
    setError(files.length > room ? `An item can have ${most} photos.` : "");
    const chosen = files.slice(0, room);
    setUploading(chosen.length);
    onBusy(true);
    // One at a time keeps a phone's memory and a slow connection from choking, and keeps the photos in order.
    for (const file of chosen) {
      try {
        const name = await uploadPhoto(owner, file);
        onChange((current) => [...current, name]);
      } catch (problem) {
        setError(explain(problem));
      }
      setUploading((count) => count - 1);
    }
    onBusy(false);
  }

  return (
    <div>
      <p className="mb-1.5 font-medium" id="photos-label">
        Photos
      </p>
      <ul aria-labelledby="photos-label" className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {photos.map((name, index) => (
          <li key={name} className="relative aspect-square overflow-hidden rounded-md bg-mist">
            <Photo name={name} alt={`Photo ${index + 1}`} sizes="180px" />
            <button
              type="button"
              aria-label={`Remove photo ${index + 1}`}
              onClick={() => onChange((current) => current.filter((other) => other !== name))}
              className="absolute right-1 top-1 grid size-11 cursor-pointer place-items-center rounded-full bg-white text-ink hover:bg-ink hover:text-white"
            >
              <Icon name="close" className="size-5" />
            </button>
            {index === 0 ? (
              <span className="absolute bottom-1.5 left-1.5 rounded-sm bg-ink px-2 py-0.5 text-xs font-semibold text-white">Main</span>
            ) : (
              <button
                type="button"
                onClick={() => onChange((current) => [name, ...current.filter((other) => other !== name)])}
                className="absolute inset-x-1 bottom-1 h-9 cursor-pointer rounded-sm bg-white/90 text-xs font-semibold hover:bg-white"
              >
                Make main
              </button>
            )}
          </li>
        ))}
        {Array.from({ length: uploading }, (_, index) => (
          <li key={index} className="grid aspect-square place-items-center rounded-md bg-mist text-sm text-muted motion-safe:animate-pulse">
            Uploading
          </li>
        ))}
        {room > 0 && uploading === 0 && (
          <li className="aspect-square">
            <label className="flex size-full cursor-pointer flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed border-palm text-sm font-semibold text-palm hover:bg-mist has-focus-visible:outline-3 has-focus-visible:outline-palm">
              <Icon name="sell" />
              Add photos
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(event) => {
                  add([...(event.target.files ?? [])]);
                  // Lets the same photo be chosen again after a failure.
                  event.target.value = "";
                }}
              />
            </label>
          </li>
        )}
      </ul>
      <ErrorLine>{error}</ErrorLine>
    </div>
  );
}
