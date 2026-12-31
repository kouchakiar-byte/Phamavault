# Amarnameh dashboard data

Processed, reconciled extracts live in `processed/`. The site never ships
`generic_timeseries.json` to the browser.

## Add a year or a supplement file

1. Run the official ETL so `processed/` contains the new
   `normalized_drug_<period>.csv.gz` and updated `schema.json`,
   `market_summary.json` and `generic_timeseries.json`.
2. Copy those files into `tools/amarnameh/processed/`.
3. Run `npm run amarnameh:build`.
4. The dashboard reads `available_periods` from the generated catalog.
   Years inside the span that are still absent stay labelled
   «داده این سال هنوز اضافه نشده».

`cagr_4y_enabled` stays false until 1401, 1402, 1403 and 1404 are all present.
The IDL gate stays disabled; `market_supply_status` is a market label
(«در آمارنامه»), not IDL membership.
