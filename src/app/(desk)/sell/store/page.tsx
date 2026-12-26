"use client";

import { useRouter } from "next/navigation";
import { useSeller } from "@/components/desk/seller-context";
import { StoreForm } from "@/components/desk/store-form";

export default function Page() {
  const router = useRouter();
  const { store, reload } = useSeller();
  return (
    <StoreForm
      store={store}
      onSaved={async () => {
        await reload();
        router.push("/sell");
      }}
    />
  );
}
