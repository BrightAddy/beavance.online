"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { ItemForm } from "@/components/desk/item-form";
import { useSeller } from "@/components/desk/seller-context";

/** /sell/item adds an item, /sell/item?id=... changes one. */
function EditItem() {
  const params = useSearchParams();
  const { items } = useSeller();
  const id = params.get("id");
  const item = items.find((other) => other.id === id);
  const back = params.get("from") === "live" ? "/sell/live" : "/sell";

  if (id && !item) return <p className="py-24 text-center text-lg">This item has been deleted.</p>;
  return <ItemForm key={id} item={item} back={back} />;
}

export default function Page() {
  return (
    <Suspense>
      <EditItem />
    </Suspense>
  );
}
