# Money outlook

Open **Money outlook** from the main navigation. This feature uses the signed-in user's existing data. No additional service or AI key is required.

- The assistant and analytics use the same recurring payment detector. It groups by merchant and currency and checks weekly, fortnightly and monthly intervals with a 15% amount tolerance. Two observations can qualify, so review possible subscriptions. Ignoring a payment only changes tracking in Aura.
- The category recommender learns from confirmed expenses. It compares merchant words and votes across up to five nearby transactions. A tie or weak match produces no suggestion. Only confirmation writes a category.
- Reports are generated on demand for the previous six calendar months with activity in the profile currency. Historical cash flow excludes transfers and rejected rows. CSV downloads contain totals.
- The forecast averages up to three months with activity and needs at least two. The simulator changes projected expense totals by up to 50% without writing to the ledger. Missing transactions and irregular income can skew the estimate.
- Spending alerts compare a charge to at least three previous expenses from the same merchant in the preceding data window. They flag unusually large charges using the median and median absolute deviation. Review them before acting.
- Savings goals are manually updated and isolated by user and currency.

The existing application startup creates the new savings goal table through SQLAlchemy metadata. Use a database role with create permission for the first rollout or have the migration owner provision the table first. Use a separate test database for the integration suite.

```sh
DATABASE_URL=sqlite:///./outlook-test.db python -m pytest -q backend/tests
cd frontend
npm ci
npm run build
```
