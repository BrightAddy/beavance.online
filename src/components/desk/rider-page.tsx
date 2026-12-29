"use client";

import { useCallback, useEffect, useState } from "react";
import { CodeForm } from "@/components/code-form";
import { Icon } from "@/components/icons";
import { TestNotice } from "@/components/test-notice";
import { runPublic } from "@/lib/database";
import type { CodeAnswer, Stage } from "@/lib/order";
import { readablePhone } from "@/lib/phone";
import { Loading, LoadFailed } from "./states";

type Delivery =
  | {
      stage: "sent";
      shop: string;
      reference: string;
      test: boolean;
      buyer: string;
      phone: string;
      address: string;
      area: string;
      locked: boolean;
      items: { name: string; option: string; quantity: number }[];
    }
  | { stage: Exclude<Stage, "packing" | "sent"> };

const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** All a rider needs, from a private link and with no account. */
export function RiderPage({ token }: { token: string }) {
  /** undefined until read, null if the link does not work. */
  const [delivery, setDelivery] = useState<Delivery | null>();
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setDelivery(uuid.test(token) ? await runPublic<Delivery | null>("rider_order", { link: token }) : null);
      setError("");
    } catch {
      setError("This did not load. Check your connection.");
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  if (delivery === undefined) return error ? <LoadFailed message={error} onRetry={load} /> : <Loading />;
  if (delivery === null) return <Notice title="This link does not work" text="Ask the seller to send you a new one." />;
  if (delivery.stage === "delivered") return <Notice done title="Delivered" text="The code was right. You can hand over the package." />;
  if (delivery.stage !== "sent") return <Notice title="This delivery is closed" text="Call the seller if you still have the package." />;

  return (
    <div className="mx-auto max-w-md py-6 md:py-10">
      <h1 className="heading">Delivery for {delivery.buyer}</h1>
      <p className="mt-1 text-muted">From {delivery.shop}</p>
      {delivery.test && <TestNotice />}
      <p className="mt-5 text-lg font-medium">
        {delivery.address}
        <span className="block text-base font-normal text-muted">{delivery.area}</span>
      </p>
      <a href={`tel:+${delivery.phone}`} className="mt-4 flex h-13 items-center justify-center rounded-full border border-line font-semibold hover:border-ink">
        Call {readablePhone(delivery.phone)}
      </a>
      <ul className="mt-5 space-y-1 border-y border-line py-4">
        {delivery.items.map((item) => (
          <li key={`${item.name}${item.option}`}>
            {item.quantity} × {item.name}
            {item.option && `, ${item.option}`}
          </li>
        ))}
      </ul>
      <p className="my-5 rounded-lg bg-ink p-4 font-medium text-white">No code, no package. Hand it over only after this page says Delivered.</p>
      <CodeForm locked={delivery.locked} onTry={(typed) => runPublic<CodeAnswer>("rider_deliver", { link: token, typed })} onDone={load} />
    </div>
  );
}

function Notice({ title, text, done = false }: { title: string; text: string; done?: boolean }) {
  return (
    <div role="status" className="py-24 text-center">
      {done && (
        <span className="mx-auto mb-5 grid size-20 place-items-center rounded-full bg-palm text-white">
          <Icon name="check" className="size-10" />
        </span>
      )}
      <h1 className="heading">{title}</h1>
      <p className="mt-2 text-lg text-muted">{text}</p>
    </div>
  );
}
