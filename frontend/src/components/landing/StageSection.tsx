import {
  ArrowUpRight,
  ArrowDownRight,
  TrendingUp,
  Wallet,
  Target,
} from "lucide-react";
import { Sculpture } from "./Sculpture";
import { scrollToId } from "../../lib/lenis";

export function StageSection({
  signedIn,
  onPrimary,
}: {
  signedIn: boolean;
  onPrimary: () => void;
}) {
  return (
    <section
      id="method"
      className="relative overflow-hidden bg-[#100c09] text-[#fff4e5]"
      style={{
        backgroundImage:
          "radial-gradient(ellipse 48% 66% at 77% 47%,#802f1188,transparent),linear-gradient(120deg,#100e0c,#170e08 80%,#0c0906)",
      }}
    >
      <div className="mx-auto max-w-[1380px] px-6 sm:px-12 lg:px-16">
        <div className="grid items-center pt-32 pb-6 lg:min-h-[85svh] lg:grid-cols-[1fr_1.03fr] lg:pt-24">
          <div className="relative z-10">
            <div className="mb-6 flex items-center gap-3 font-mono text-[11px] uppercase tracking-[.17em] text-orange-200">
              <span className="h-px w-9 bg-orange-400" /> Personal finance
            </div>
            <h1 className="font-display text-[clamp(4.1rem,8.1vw,8.25rem)] leading-[.96] tracking-[-.045em]">
              Your money,
              <br />
              <em className="text-[#ff995a]">in focus.</em>
            </h1>
            <p className="mt-7 max-w-[435px] text-[17px] leading-relaxed text-[#dacdc1]">
              See where your money goes, catch unusual charges and test next
              month’s budget before you spend.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-6">
              <button
                className="flex items-center gap-4 rounded-full bg-[#ff8640] py-4 px-6 font-medium text-black transition hover:bg-[#ffa16a]"
                onClick={onPrimary}
              >
                {signedIn ? "Open workspace" : "Get started"}
                <ArrowUpRight size={18} />
              </button>
              <button
                className="flex items-center gap-2 text-sm hover:text-orange-200"
                onClick={() => scrollToId("product")}
              >
                Explore Aura <ArrowDownRight size={16} />
              </button>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-[660px]">
            <Sculpture />
            <div
              aria-hidden
              className="absolute bottom-[8%] right-[2%] rounded-2xl border border-orange-200/25 bg-[#21140bbb] px-5 py-3 shadow-2xl backdrop-blur-xl"
            >
              <div className="flex items-center gap-2 text-[13px] text-orange-100">
                <TrendingUp size={15} /> Cash flow
              </div>
              <svg width="137" height="39" viewBox="0 0 137 39" fill="none">
                <path
                  d="M1 34Q14 19 24 23T45 16T66 22T87 14L100 7"
                  stroke="#ff9b50"
                  strokeWidth="2.3"
                />
                <path
                  d="M100 7Q115 22 135 3"
                  stroke="#ffbe89"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
              </svg>
            </div>
          </div>
        </div>
        <div className="grid gap-5 border-t border-white/15 py-8 sm:grid-cols-3">
          {(
            [
              [
                Wallet,
                "Track spending",
                "Import statements and review categories.",
              ],
              [
                TrendingUp,
                "Look ahead",
                "Forecast cash flow from your history.",
              ],
              [Target, "Plan a goal", "Track savings against a target."],
            ] as const
          ).map(([Icon, title, desc]) => (
            <div className="flex gap-4" key={title}>
              <Icon className="mt-1 shrink-0 text-orange-300" size={19} />
              <div>
                <h3 className="text-base font-medium">{title}</h3>
                <p className="mt-1 text-[13px] text-white/60">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
