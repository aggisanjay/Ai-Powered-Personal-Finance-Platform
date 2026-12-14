"""Historical estimates using only the signed-in user's confirmed labels and cash flows."""

import re
from collections import Counter, defaultdict
from statistics import median
from datetime import date, timedelta

from dateutil.relativedelta import relativedelta
from backend.app.models import Transaction, Category, SavingsGoal
from .calculator import (
    calculate_monthly_summary,
    detect_recurring_expenses,
    quantize_money,
)


def words(tx):
    return set(
        re.findall(r"[^\W\d_]{3,}", (tx.merchant or tx.description or "").casefold())
    ) - {"payment", "card", "purchase", "online", "debit"}


def classify(rows, categories):
    # Sparse nearest-neighbour classifier. Candidate labels never change the ledger.
    index = defaultdict(list)
    pending = []
    for tx in rows:
        features = words(tx)
        if not tx.category_id:
            pending.append((tx, features))
        elif tx.category_id in categories and tx.review_status == "confirmed":
            for word in features:
                index[word].append((tx.id, features, tx.category_id))
    for tx, features in pending:
        matches = {
            n: (len(features & other) / len(features | other), cat)
            for word in features
            for n, other, cat in index[word]
        }
        votes = Counter()
        for score, category in sorted(matches.values(), reverse=True)[:5]:
            if score >= 0.45:
                votes[category] += score
        best = votes.most_common(2)
        if best and (len(best) == 1 or best[0][1] > best[1][1]):
            yield dict(
                id=tx.id,
                merchant=tx.merchant or tx.description,
                amount=abs(tx.amount),
                date=tx.transaction_date,
                category=best[0][0],
                matches=len(matches),
            )


def anomalies(rows, today):
    history = defaultdict(list)
    for tx in rows:
        name = (tx.merchant or tx.description or "").strip()
        if not name:
            continue
        amounts = history[name.casefold()]
        amount = abs(tx.amount)
        if len(amounts) >= 3 and (today - tx.transaction_date).days <= 90:
            typical = median(amounts)
            mad = median(abs(v - typical) for v in amounts)
            if amount > max(2 * typical, typical + 4 * mad):
                yield dict(
                    id=tx.id,
                    merchant=name,
                    date=tx.transaction_date,
                    amount=amount,
                    typical=typical,
                )
        amounts.append(amount)


def outlook(db, user, today=None):
    today = today or date.today()
    currency = user.currency_code
    first = today.replace(day=1)
    reports = []
    for offset in range(1, 7):
        key = (first - relativedelta(months=offset)).strftime("%Y-%m")
        summary = calculate_monthly_summary(db, user.id, key, currency=currency)
        if summary.transaction_count:
            reports.append(
                dict(
                    month=key,
                    income=summary.total_income,
                    spent=summary.total_expenses,
                    net=summary.net_cash_flow,
                    count=summary.transaction_count,
                )
            )
    sample = reports[:3]
    forecast = None
    if len(sample) >= 2:
        forecast = {
            field: quantize_money(sum(row[field] for row in sample) / len(sample))
            for field in ("income", "spent")
        }
        forecast["net"] = forecast["income"] - forecast["spent"]
    categories = {
        c.id: c.name
        for c in db.query(Category).filter_by(user_id=user.id, is_income=False)
    }
    rows = (
        db.query(Transaction)
        .filter(
            Transaction.user_id == user.id,
            Transaction.currency == currency,
            Transaction.amount < 0,
            Transaction.transaction_date <= today,
            Transaction.transaction_date >= first - relativedelta(months=12),
            Transaction.review_status != "rejected",
            Transaction.transaction_type != "transfer",
        )
        .order_by(Transaction.transaction_date, Transaction.id)
        .all()
    )
    plans = []
    for r in detect_recurring_expenses(db, user.id):
        if r.currency != currency:
            continue
        due = r.last_payment_date + (
            relativedelta(months=1)
            if r.interval_days == 30
            else timedelta(days=r.interval_days)
        )
        plans.append(
            dict(
                id=r.id,
                merchant=r.merchant,
                amount=r.amount,
                interval=r.interval_days,
                status=r.status,
                expected=due,
                last=r.last_payment_date,
            )
        )
    goals = [
        dict(id=g.id, title=g.title, target=g.target, saved=g.saved)
        for g in db.query(SavingsGoal)
        .filter_by(user_id=user.id, currency=currency)
        .order_by(SavingsGoal.id)
    ]
    return dict(
        currency=currency,
        reports=reports,
        forecast=forecast,
        sample=len(sample),
        categories=categories,
        suggestions=list(classify(rows, categories))[::-1][:25],
        anomalies=list(anomalies(rows, today))[::-1][:15],
        subscriptions=plans,
        goals=goals,
    )
