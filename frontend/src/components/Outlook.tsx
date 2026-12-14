import { useEffect, useState } from "react";
import { planning } from "../api";
import {
  ArrowUpRight,
  Download,
  Target,
  Repeat,
  Activity,
  Sparkles,
} from "lucide-react";
import "./outlook.css";

type Goal = { id?: number; title: string; target: number; saved: number };
type Report = {
  month: string;
  spent: number;
  income: number;
  net: number;
  count: number;
};
type OutlookData = {
  currency: string;
  forecast: Report | null;
  reports: Report[];
  sample: number;
  goals: Goal[];
  anomalies: {
    id: number;
    merchant: string;
    date: string;
    amount: number;
    typical: number;
  }[];
  subscriptions: {
    id: number;
    merchant: string;
    expected: string;
    status: string;
    interval: number;
    amount: number;
  }[];
  suggestions: {
    id: number;
    merchant: string;
    amount: number;
    category: number;
    date: string;
    matches: number;
  }[];
  categories: Record<string, string>;
};
const blank: Goal = { title: "", target: 0, saved: 0 };
export function Outlook() {
  const [data, set] = useState<OutlookData>();
  const [err, fail] = useState("");
  const [busy, lock] = useState(false);
  const [delta, adjust] = useState(0);
  const [goal, edit] = useState<Goal>(blank);
  async function sync(path?: string, body: unknown = {}) {
    fail("");
    lock(true);
    try {
      if (path) await planning(path, body);
      set(await planning<OutlookData>());
      if (path?.startsWith("/goals")) edit(blank);
    } catch (e) {
      fail(e instanceof Error ? e.message : "Unable to load your data");
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    void sync();
  }, []);
  if (!data)
    return (
      <div role="status">
        {err || "Preparing your outlook…"}
        {err && <button onClick={() => sync()}>Retry</button>}
      </div>
    );
  const money = (n: number) =>
    new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: data.currency,
    }).format(n);
  const projection = data.forecast;
  const amount = projection
    ? Math.round(
        (Number(projection.income) -
          Number(projection.spent) * (1 + delta / 100)) *
          100,
      ) / 100
    : 0;
  const download = (r: Report) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        [
          [
            "Month,Currency,Income,Expenses,Net,Transactions",
            [r.month, data.currency, r.income, r.spent, r.net, r.count].join(
              ",",
            ),
          ].join("\n"),
        ],
        { type: "text/csv" },
      ),
    );
    a.download = "Aura-" + r.month + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  return (
    <section className="outlook">
      <header>
        <div className="kicker">PLANNING / {data.currency}</div>
        <h1>Money outlook</h1>
        <p>
          Check recurring payments, review suggestions and explore your next
          month.
        </p>
      </header>
      {err && <p role="alert">{err}</p>}
      <div className="o-grid">
        <article className="o-forecast">
          <h2>
            <Activity /> Monthly cash flow
          </h2>
          {!projection ? (
            <p>
              Import at least two completed months of transactions in{" "}
              {data.currency} to see a projection.
            </p>
          ) : (
            <>
              <strong>{money(amount)}</strong>
              <p>
                Projected monthly net · average of {data.sample} recent months
                with records
              </p>
              <div className="o-line">
                <span>
                  Income
                  <br />
                  {money(+projection.income)}
                </span>
                <span>
                  Expenses
                  <br />
                  {money(+projection.spent * (1 + delta / 100))}
                </span>
              </div>
              <label>
                What if spending changes by {delta > 0 ? "+" : ""}
                {delta}%?
                <input
                  type="range"
                  min="-50"
                  max="50"
                  value={delta}
                  onChange={(e) => adjust(+e.target.value)}
                />
              </label>
              <button onClick={() => adjust(0)}>Reset estimate</button>
            </>
          )}
        </article>
        <article>
          <h2>
            <Target /> Savings goals
          </h2>
          {data.goals.map((g) => (
            <div key={g.id}>
              <div className="o-line">
                <span>
                  {g.title}
                  <small>
                    {money(+g.saved)} of {money(+g.target)}
                  </small>
                </span>
                <button onClick={() => edit(g)}>Update</button>
              </div>
              <progress value={+g.saved} max={+g.target} />
            </div>
          ))}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sync("/goals" + (goal.id ? "?goal_id=" + goal.id : ""), {
                title: goal.title,
                target: goal.target,
                saved: goal.saved,
              });
            }}
          >
            <label>
              Goal name
              <input
                required
                maxLength={80}
                placeholder="Emergency fund"
                value={goal.title}
                onChange={(e) => edit({ ...goal, title: e.target.value })}
              />
            </label>
            <div className="o-line">
              {(["target", "saved"] as const).map((k) => (
                <label key={k}>
                  {k === "target" ? "Target" : "Saved so far"}
                  <input
                    type="number"
                    min={k === "target" ? 0.01 : 0}
                    step=".01"
                    required={k === "target"}
                    value={goal[k] || ""}
                    placeholder="0.00"
                    onChange={(e) => edit({ ...goal, [k]: +e.target.value })}
                  />
                </label>
              ))}
            </div>
            <button disabled={busy}>
              {goal.id ? "Save changes" : "Add goal"} <ArrowUpRight size={14} />
            </button>{" "}
            {goal.id && (
              <button type="button" onClick={() => edit(blank)}>
                Cancel
              </button>
            )}
          </form>
        </article>
        <article>
          <h2>
            <Sparkles /> Review categories
          </h2>
          <p>
            Suggested from similar transactions you confirmed. Nothing changes
            until you approve.
          </p>
          {!data.suggestions.length && (
            <p>No matching unclassified expenses.</p>
          )}
          {data.suggestions.map((r) => (
            <form
              key={r.id}
              onSubmit={(e) => {
                e.preventDefault();
                void sync(
                  "/review/" +
                    r.id +
                    "?category=" +
                    new FormData(e.currentTarget).get("cat"),
                );
              }}
            >
              <div className="o-line">
                <span>
                  {r.merchant}
                  <small>
                    {r.date} · {r.matches} similar
                  </small>
                </span>
                {money(+r.amount)}
              </div>
              <div className="o-line">
                <select
                  name="cat"
                  aria-label={"Category for " + r.merchant}
                  defaultValue={r.category}
                >
                  {Object.entries(data.categories).map(([id, name]) => (
                    <option value={id} key={id}>
                      {name}
                    </option>
                  ))}
                </select>
                <button disabled={busy}>Approve</button>
              </div>
            </form>
          ))}
        </article>
        <article>
          <h2>
            <Repeat /> Subscriptions
          </h2>
          <p>
            Estimated from payment intervals. Ignoring an item only changes
            tracking in Aura.
          </p>
          {!data.subscriptions.length && <p>No repeated payments found.</p>}
          {data.subscriptions.map((r) => (
            <div className="o-line" key={r.id}>
              <span>
                {r.merchant} · {money(+r.amount)}
                <small>
                  {r.status === "ignored"
                    ? "Ignored"
                    : (r.interval === 30
                        ? "Monthly"
                        : "Every " + r.interval + " days") +
                      " · " +
                      (r.expected < new Date().toISOString().slice(0, 10)
                        ? "Last expected "
                        : "Expected ") +
                      r.expected}
                </small>
              </span>
              <button
                disabled={busy}
                onClick={() =>
                  sync(
                    "/subscriptions/" +
                      r.id +
                      "?status=" +
                      (r.status === "ignored" ? "active" : "ignored"),
                  )
                }
              >
                {r.status === "ignored" ? "Track" : "Ignore"}
              </button>
            </div>
          ))}
        </article>
        <article>
          <h2>
            <Activity /> Unusual spending
          </h2>
          <p>
            Last 90 days · at least three previous charges with the merchant.
          </p>
          {!data.anomalies.length && <p>No unusual charges detected.</p>}
          {data.anomalies.map((r) => (
            <div className="o-line" key={r.id}>
              <span>
                {r.merchant}
                <small>
                  {r.date} · Usual {money(+r.typical)}
                </small>
              </span>
              {money(+r.amount)}
            </div>
          ))}
        </article>
        <article>
          <h2>
            <Download /> Monthly reports
          </h2>
          <p>
            Automatically prepared for completed months with data. Download a
            CSV with income, expenses and net cash flow.
          </p>
          {!data.reports.length && <p>No completed months yet.</p>}
          {data.reports.map((r) => (
            <div key={r.month} className="o-line">
              <span>
                {r.month}
                <small>
                  Net {money(+r.net)} · {r.count} entries
                </small>
              </span>
              <button onClick={() => download(r)}>
                CSV <Download size={14} />
              </button>
            </div>
          ))}
        </article>
      </div>
    </section>
  );
}
