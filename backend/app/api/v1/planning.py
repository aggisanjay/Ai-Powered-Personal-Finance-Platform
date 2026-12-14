from decimal import Decimal
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from backend.app.core.database import get_db
from backend.app.api.deps import get_current_user
from backend.app.analytics.outlook import outlook
from backend.app.models import Category, Transaction, SavingsGoal, RecurringExpense
from backend.app.services.audit_service import log_audit_event

router = APIRouter(prefix="/planning", tags=["Planning"])


class Goal(BaseModel):
    title: str = Field(min_length=1, max_length=80, pattern=r"\S")
    target: Decimal = Field(gt=0, max_digits=14, decimal_places=2)
    saved: Decimal = Field(ge=0, max_digits=14, decimal_places=2)


def owned(db, model, uid, key):
    obj = db.query(model).filter_by(user_id=uid, id=key).first()
    if obj is None:
        raise HTTPException(404, "Record unavailable")
    return obj


@router.get("")
def read(db: Session = Depends(get_db), user=Depends(get_current_user)):
    return outlook(db, user)


@router.post("/goals")
def goal(
    body: Goal,
    goal_id: int | None = None,
    db: Session = Depends(get_db),
    user=Depends(get_current_user),
):
    row = (
        owned(db, SavingsGoal, user.id, goal_id)
        if goal_id is not None
        else SavingsGoal(user_id=user.id, currency=user.currency_code)
    )
    if row.currency != user.currency_code:
        raise HTTPException(409, "Currency changed")
    row.title, row.target, row.saved = body.title.strip(), body.target, body.saved
    db.add(row)
    db.flush()
    log_audit_event(db, user.id, "save", "goal", str(row.id))
    return {"id": row.id}


@router.post("/subscriptions/{key}")
def subscription(
    key: int,
    status: Literal["active", "ignored"],
    db: Session = Depends(get_db),
    user=Depends(get_current_user),
):
    row = owned(db, RecurringExpense, user.id, key)
    row.status = status
    log_audit_event(db, user.id, status, "recurring", str(key))
    return {"status": status}


@router.post("/review/{key}")
def review(
    key: int,
    category: int,
    db: Session = Depends(get_db),
    user=Depends(get_current_user),
):
    row = owned(db, Transaction, user.id, key)
    cat = owned(db, Category, user.id, category)
    if (
        row.category_id
        or row.review_status == "rejected"
        or row.amount >= 0
        or cat.is_income
        or row.transaction_type == "transfer"
        or row.currency != user.currency_code
    ):
        raise HTTPException(409, "This suggestion is no longer applicable")
    row.category_id = cat.id
    row.categorization_method = "reviewed"
    row.review_status = "confirmed"
    log_audit_event(db, user.id, "categorize", "transaction", str(key))
    return {"ok": True}
