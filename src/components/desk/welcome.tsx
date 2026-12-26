import { formatCedi } from "@/lib/catalogue";
import { commissionPercent, sellerShare } from "@/lib/seller/commission";
import { SignIn } from "./sign-in";

const example = 200;

const terms = [
  { label: "Opening a store and adding items", value: "Free" },
  { label: "Beavance keeps, from each sale", value: `${commissionPercent}%` },
  { label: `You get, from a ${formatCedi(example)} sale`, value: formatCedi(sellerShare(example)) },
];

/** What a seller sees before signing in. */
export function Welcome() {
  return (
    <div className="grid gap-8 py-8 md:grid-cols-2 md:grid-rows-[auto_1fr] md:gap-x-16 md:py-16">
      <div>
        <h1 className="title">Open your store</h1>
        <p className="mt-4 max-w-md text-lg leading-snug">
          Put what you show on your lives in one place, with prices people can see and a link you can share.
        </p>
      </div>
      <section aria-labelledby="sign-in" className="md:row-span-2 md:self-start md:rounded-lg md:border md:border-line md:p-8">
        <h2 id="sign-in" className="mb-4 text-xl font-semibold tracking-tight">
          Start or sign in
        </h2>
        <SignIn />
      </section>
      <div className="max-w-md">
        <dl className="divide-y divide-line border-y border-line">
          {terms.map(({ label, value }) => (
            <div key={label} className="flex items-baseline justify-between gap-4 py-3.5">
              <dt>{label}</dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-muted">Shoppers can pay on Beavance soon. Set up your store now so you are ready.</p>
      </div>
    </div>
  );
}
