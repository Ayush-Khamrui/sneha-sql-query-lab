"use strict";

const phases = ["SQL foundations", "Relational analysis", "Advanced analytics", "Interview readiness"];
const timetable = [
  ["Learn", "60 min", "Read the lesson and write the key rule in your own words."],
  ["Walkthrough", "45 min", "Run the worked example. Predict the result before changing a clause."],
  ["Hands-on lab", "105 min", "Solve both lab tasks and use Check answer after each attempt."],
  ["Interview drill", "60 min", "Solve the timed question, then explain your grain and edge cases aloud."],
  ["Review", "30 min", "Compare your approach with the solution and note one mistake to revisit."],
];

function lesson(title, focus, notes, walkthrough, ...tasks) {
  return { title, focus, notes, walkthrough, tasks: tasks.map(([title, prompt, hint, sql], i) => ({
    title, prompt, hint, sql, type: i === 2 ? "Interview" : "Lab",
  })) };
}

const course = [
lesson("Read your first query", "SELECT · aliases · DISTINCT",
  ["A table is a collection of rows with named columns. State what one row represents before querying. In orders, a row represents one order.",
   "SELECT chooses columns and FROM chooses the source. AS gives results readable labels. DISTINCT deduplicates the full combination of selected columns.",
   "Preview a few records before counting or aggregating. Ask whether you need one row per record or one row per unique value."],
  ["Preview five customer records, with clear column names.", `SELECT customer_id, name AS customer_name, city
FROM customers
ORDER BY customer_id
LIMIT 5;`],
  ["Order export","Return order_id, order_date, and total from orders.","Name the three required columns immediately after SELECT.",`SELECT order_id, order_date, total FROM orders;`],
  ["Channel list","Return one row per distinct channel in orders.","Select only channel before applying DISTINCT.",`SELECT DISTINCT channel FROM orders;`],
  ["Unique dimensions","In 8 minutes, return all unique combinations of city and segment. Keep the missing-city group.","DISTINCT compares pairs when two columns are selected.",`SELECT DISTINCT city, segment FROM customers;`]),
lesson("Filter the right rows", "WHERE · AND / OR · IN · BETWEEN",
  ["WHERE keeps rows where the condition is true. SQL uses single quotes for strings. IN is shorthand for matching any value in a list.",
   "AND is evaluated before OR. Use parentheses to make the business logic explicit. BETWEEN includes both boundaries.",
   "For date or timestamp ranges, prefer an inclusive start and exclusive end. This includes the entire final day regardless of timestamp precision."],
  ["Inspect delivered app orders worth at least ₹1,000.",`SELECT order_id, total, channel
FROM orders
WHERE status = 'delivered'
  AND channel = 'app' AND total >= 1000;`],
  ["Two markets","Return customer_id, city for customers in Pune or Kolkata.","Use IN with two strings.",`SELECT customer_id, city FROM customers WHERE city IN ('Pune','Kolkata');`],
  ["April orders","Return order_id, order_date for all orders in April 2025.","Start at April 1 and stop before May 1.",`SELECT order_id, order_date FROM orders
WHERE order_date >= '2025-04-01' AND order_date < '2025-05-01';`],
  ["Translate a stakeholder rule","In 10 minutes, return order_id, channel, total for delivered orders from web or app with total above ₹800.","All three conditions must be true.",`SELECT order_id, channel, total FROM orders
WHERE status='delivered' AND channel IN ('web','app') AND total>800;`]),
lesson("Sort, rank a list, and handle NULL", "ORDER BY · LIMIT · IS NULL · COALESCE",
  ["Result order is unspecified without ORDER BY. Add a stable tie-breaker such as a unique ID when selecting a top-N list.",
   "NULL represents a missing or unknown value. Use IS NULL and IS NOT NULL to test it. COALESCE returns the first available value.",
   "When reporting, label missing categories visibly. Replacing a missing number with zero is a separate business decision."],
  ["Show the five largest orders with deterministic ties.",`SELECT order_id, total FROM orders
ORDER BY total DESC, order_id ASC
LIMIT 5;`],
  ["Missing city audit","Return customer_id and name for customers with no recorded city.","Use IS NULL.",`SELECT customer_id, name FROM customers WHERE city IS NULL;`],
  ["Friendly city label","Return customer_id and city_label, using Unknown for missing cities.","Put city before the fallback in COALESCE.",`SELECT customer_id, COALESCE(city,'Unknown') AS city_label FROM customers;`],
  ["Top ten support cases","In 10 minutes, return ticket_id and opened_at for the ten most recent unresolved tickets. Break ties by larger ticket_id.","Open tickets have a missing closed_at.",`SELECT ticket_id, opened_at FROM tickets
WHERE closed_at IS NULL ORDER BY opened_at DESC, ticket_id DESC LIMIT 10;`]),
lesson("Turn rows into KPIs", "COUNT · SUM · AVG · GROUP BY · HAVING",
  ["Aggregate functions reduce rows to a metric. COUNT(*) counts rows. COUNT(column) counts non-NULL values, and COUNT(DISTINCT column) counts unique non-NULL values.",
   "GROUP BY defines the reporting grain. WHERE filters rows before aggregation. HAVING filters the calculated groups.",
   "State which order statuses are eligible for each KPI. This course uses delivered orders for recognized revenue, with amount taken from orders.total."],
  ["Compute revenue and order count per channel.",`SELECT channel, COUNT(*) AS orders, SUM(total) AS revenue
FROM orders WHERE status='delivered'
GROUP BY channel;`],
  ["City populations","Return city and customer_count for each recorded city.","Exclude missing cities before GROUP BY.",`SELECT city, COUNT(*) AS customer_count FROM customers
WHERE city IS NOT NULL GROUP BY city;`],
  ["Average order value","Return channel and aov rounded to two decimals for delivered orders.","Average the order-level total.",`SELECT channel, ROUND(AVG(total),2) AS aov FROM orders
WHERE status='delivered' GROUP BY channel;`],
  ["Active customer segments","In 12 minutes, return customer_id and delivered_orders for customers with at least three delivered orders.","Filter orders first, then apply HAVING to the count.",`SELECT customer_id, COUNT(*) AS delivered_orders FROM orders
WHERE status='delivered' GROUP BY customer_id HAVING COUNT(*)>=3;`]),
lesson("Build a conditional KPI report", "CASE · conditional aggregation · NULLIF",
  ["CASE evaluates branches top to bottom and uses the first match. Put the most specific condition first.",
   "SUM(CASE WHEN … THEN 1 ELSE 0 END) counts qualifying rows. Choose a denominator that matches the business question.",
   "Use 100.0 to avoid integer truncation and NULLIF to catch a zero denominator. In SQLite, ROUND(value,2) rounds the displayed rate."],
  ["Report delivered share by channel.",`SELECT channel, COUNT(*) AS all_orders,
  ROUND(100.0*SUM(CASE WHEN status='delivered' THEN 1 ELSE 0 END)
    /NULLIF(COUNT(*),0),2) AS delivered_pct
FROM orders GROUP BY channel;`],
  ["Basket tiers","Return order_id and tier, using 'high' for total at least 1500 and 'standard' otherwise.","Use CASE with a single threshold.",`SELECT order_id, CASE WHEN total>=1500 THEN 'high' ELSE 'standard' END AS tier
FROM orders;`],
  ["Support backlog","Return priority and open_count, including each priority even if it has zero open tickets.","Count unresolved cases inside the aggregate.",`SELECT priority, SUM(CASE WHEN closed_at IS NULL THEN 1 ELSE 0 END) AS open_count
FROM tickets GROUP BY priority;`],
  ["Cancellation report","In 15 minutes, report channel, total_orders, cancelled_orders and cancellation_pct. Use all orders as the denominator and round to two decimals.","Make numerator and denominator share the same channel group.",`SELECT channel, COUNT(*) AS total_orders,
  SUM(CASE WHEN status='cancelled' THEN 1 ELSE 0 END) AS cancelled_orders,
  ROUND(100.0*SUM(CASE WHEN status='cancelled' THEN 1 ELSE 0 END)
    /NULLIF(COUNT(*),0),2) AS cancellation_pct
FROM orders GROUP BY channel;`]),
lesson("Join tables at the right grain", "INNER JOIN · aliases · keys · cardinality",
  ["A primary key identifies a row. A foreign key points to a related row. An INNER JOIN keeps matching pairs.",
   "A one-to-many join replicates rows from the one side. Joining orders to order_items changes the grain from one row per order to one per order-product pair.",
   "Qualify shared column names with aliases. Check counts and uniqueness before summing a measure after a join."],
  ["Attach each order to its customer's city.",`SELECT o.order_id, c.city, o.total
FROM orders AS o INNER JOIN customers AS c
  ON o.customer_id=c.customer_id;`],
  ["Product line items","Return order_id, product name and qty for each line item.","Join order_items to products on product_id.",`SELECT i.order_id, p.name, i.qty FROM order_items i
JOIN products p ON p.product_id=i.product_id;`],
  ["Delivered revenue by city","Return city and revenue for delivered orders. Include the NULL city group.","Stay at order grain and join to a unique customer key.",`SELECT c.city, SUM(o.total) AS revenue FROM orders o
JOIN customers c ON c.customer_id=o.customer_id
WHERE o.status='delivered' GROUP BY c.city;`],
  ["Category revenue","In 15 minutes, report category and revenue from delivered orders. Calculate revenue from quantity times unit price.","Join items to orders and products. Avoid summing orders.total after the item join.",`SELECT p.category, SUM(i.qty*i.unit_price) AS revenue FROM order_items i
JOIN products p ON p.product_id=i.product_id
JOIN orders o ON o.order_id=i.order_id
WHERE o.status='delivered' GROUP BY p.category;`]),
lesson("Keep unmatched records", "LEFT JOIN · unmatched rows · NOT EXISTS",
  ["LEFT JOIN keeps every left-side row and supplies NULLs for unmatched right-side fields.",
   "A right-table condition in WHERE can drop unmatched rows. Put match eligibility such as delivered status in ON when you need to retain zero-activity customers.",
   "Count a right-side key with COUNT(key) for zero when no rows match. NOT EXISTS expresses the absence of any qualifying match."],
  ["Count delivered orders per customer, including zero.",`SELECT c.customer_id, COUNT(o.order_id) AS delivered_orders
FROM customers c LEFT JOIN orders o
  ON o.customer_id=c.customer_id AND o.status='delivered'
GROUP BY c.customer_id;`],
  ["Never ordered","Return customer_id and name for customers with no orders at all.","LEFT JOIN then test the right-side primary key.",`SELECT c.customer_id,c.name FROM customers c
LEFT JOIN orders o ON o.customer_id=c.customer_id WHERE o.order_id IS NULL;`],
  ["Zero-inclusive revenue","Return customer_id and revenue from delivered orders. Include all customers and use 0 when no order qualifies.","Filter status in ON, then COALESCE the sum.",`SELECT c.customer_id, COALESCE(SUM(o.total),0) AS revenue FROM customers c
LEFT JOIN orders o ON o.customer_id=c.customer_id AND o.status='delivered'
GROUP BY c.customer_id;`],
  ["Find the activation gap","In 15 minutes, return customer_id for every customer who has never had a delivered order. A cancelled or refunded order does not qualify.","Put the delivery condition inside NOT EXISTS.",`SELECT c.customer_id FROM customers c WHERE NOT EXISTS (
  SELECT 1 FROM orders o WHERE o.customer_id=c.customer_id AND o.status='delivered'
);`]),
lesson("Structure multi-step queries", "subqueries · CTEs · UNION ALL",
  ["A scalar subquery returns one value and can be used in a comparison. An uncorrelated subquery can run independently of the outer query.",
   "A common table expression (CTE) names an intermediate query for the duration of one statement. State the grain of each CTE before joining it.",
   "UNION ALL appends rows and preserves duplicates. UNION removes duplicate rows across the selected columns. Align column positions and compatible types."],
  ["Return delivered orders above the delivered-order average.",`WITH benchmark AS (
  SELECT AVG(total) AS aov FROM orders WHERE status='delivered'
)
SELECT order_id, total FROM orders
WHERE status='delivered' AND total>(SELECT aov FROM benchmark);`],
  ["Two activity feeds","Return source and activity_id for all orders and all support tickets. Use source labels 'order' and 'ticket'.","Both branches should return two columns in the same order.",`SELECT 'order' AS source,order_id AS activity_id FROM orders
UNION ALL SELECT 'ticket',ticket_id FROM tickets;`],
  ["Spend threshold","Return customer_id and revenue where delivered revenue is above ₹5,000. Use a CTE named spend.","Aggregate in spend, then filter its revenue column.",`WITH spend AS (SELECT customer_id,SUM(total) AS revenue FROM orders
WHERE status='delivered' GROUP BY customer_id)
SELECT customer_id,revenue FROM spend WHERE revenue>5000;`],
  ["Compare channels against a baseline","In 20 minutes, return channel and aov rounded to two decimals for channels whose delivered AOV is above the overall delivered AOV. Use unrounded values for the comparison.","The overall average is weighted by orders. Compute it from individual order totals.",`WITH delivered AS (SELECT channel,total FROM orders WHERE status='delivered')
SELECT channel,ROUND(AVG(total),2) AS aov FROM delivered
GROUP BY channel HAVING AVG(total)>(SELECT AVG(total) FROM delivered);`]),
lesson("Work with dates and durations", "DATE · STRFTIME · JULIANDAY",
  ["ISO dates sort chronologically as text. Use strftime('%Y-%m', value) for calendar-month buckets in SQLite.",
   "Use julianday(end) minus julianday(start) for elapsed days. Multiply by 24 for elapsed hours. Exclude unresolved tickets from closed-ticket duration metrics.",
   "Use half-open reporting periods. PostgreSQL commonly uses date_trunc and interval arithmetic for these same patterns."],
  ["Count monthly delivered orders.",`SELECT strftime('%Y-%m',order_date) AS month, COUNT(*) AS delivered_orders
FROM orders WHERE status='delivered' GROUP BY month ORDER BY month;`],
  ["Monthly signups","Return signup_month and signups for every month present in customers.","Group by the formatted signup_date.",`SELECT strftime('%Y-%m',signup_date) AS signup_month,COUNT(*) AS signups
FROM customers GROUP BY signup_month;`],
  ["Time to close","Return ticket_id and hours_to_close rounded to two decimals for closed tickets.","Subtract the two Julian day values and multiply by 24.",`SELECT ticket_id,ROUND(24*(julianday(closed_at)-julianday(opened_at)),2) AS hours_to_close
FROM tickets WHERE closed_at IS NOT NULL;`],
  ["Calendar reporting drill","In 15 minutes, return month, channel and revenue for delivered orders in Q2 2025. Use calendar months and omit month-channel groups with no eligible orders.","Q2 starts April 1 and ends before July 1.",`SELECT strftime('%Y-%m',order_date) AS month,channel,SUM(total) AS revenue
FROM orders WHERE status='delivered'
AND order_date>='2025-04-01' AND order_date<'2025-07-01'
GROUP BY month,channel;`]),
lesson("Reconcile and clean a report", "TRIM · duplicate keys · reconciliation",
  ["Clean at the appropriate stage. TRIM removes edge spaces and NULLIF can turn blanks into NULL. Preserve the original meaning of unknown values.",
   "Audit duplicates by grouping at the expected grain and filtering with HAVING. Some repeats, such as multiple events in one session, are legitimate.",
   "Reconcile totals before sharing metrics. Comparing order totals with item sums is a stronger check than eyeballing a sample. Round currency differences when appropriate."],
  ["Find sessions with repeated views.",`SELECT session_id,COUNT(*) AS view_events FROM events
WHERE step='view' GROUP BY session_id HAVING COUNT(*)>1;`],
  ["Clean city dimension","Return customer_id and city_clean. Trim city, treat blank as missing, and display Unknown for missing.","Nest TRIM inside NULLIF, then COALESCE.",`SELECT customer_id,COALESCE(NULLIF(TRIM(city),''),'Unknown') AS city_clean
FROM customers;`],
  ["Reconcile all orders","Return order_id, stored_total and item_total for each order. Use zero if there are no items.","LEFT JOIN then group at order grain.",`SELECT o.order_id,o.total AS stored_total,COALESCE(SUM(i.qty*i.unit_price),0) AS item_total
FROM orders o LEFT JOIN order_items i ON i.order_id=o.order_id
GROUP BY o.order_id,o.total;`],
  ["Debug an inflated dashboard","In 18 minutes, return total_revenue for delivered orders that have at least one line. Count each order total once.","Use EXISTS, or deduplicate by order_id before summing. Distinct totals can belong to different orders.",`SELECT SUM(o.total) AS total_revenue FROM orders o
WHERE o.status='delivered' AND EXISTS (
  SELECT 1 FROM order_items i WHERE i.order_id=o.order_id
);`])
];

course.push(
lesson("Use window functions", "OVER · PARTITION BY · ranking · window frames",
  ["Window functions calculate across a group while preserving each input row. PARTITION BY defines the groups and window ORDER BY defines the calculation order.",
   "ROW_NUMBER assigns a unique sequence. RANK leaves gaps after ties. DENSE_RANK keeps ranks consecutive. Choose the function that matches the requirement.",
   "For row-by-row running sums, specify ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW and use a stable tie-breaker."],
  ["Show delivered orders next to each customer's delivered spend.",`SELECT order_id,customer_id,total,
  SUM(total) OVER (PARTITION BY customer_id) AS customer_revenue
FROM orders WHERE status='delivered';`],
  ["Latest purchase per customer","Return customer_id, order_id and order_date for each customer's latest delivered order. Break date ties by larger order_id.","Rank inside a CTE and filter row number outside.",`WITH ranked AS (SELECT *,ROW_NUMBER() OVER (
  PARTITION BY customer_id ORDER BY order_date DESC,order_id DESC) AS rn
  FROM orders WHERE status='delivered')
SELECT customer_id,order_id,order_date FROM ranked WHERE rn=1;`],
  ["Running customer spend","Return customer_id, order_id and running_revenue for delivered orders, ordered within each customer by date then ID.","Partition by customer and add an explicit ROWS frame.",`SELECT customer_id,order_id,SUM(total) OVER (
  PARTITION BY customer_id ORDER BY order_date,order_id
  ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_revenue
FROM orders WHERE status='delivered';`],
  ["Top three values per channel","In 20 minutes, return channel, order_id, total and price_rank for orders in the top three distinct delivered totals per channel. Include all ties.","Use DENSE_RANK on total only. An ID in the window sort would break ties.",`WITH ranked AS (SELECT channel,order_id,total,DENSE_RANK() OVER (
  PARTITION BY channel ORDER BY total DESC) AS price_rank
  FROM orders WHERE status='delivered')
SELECT channel,order_id,total,price_rank FROM ranked WHERE price_rank<=3;`]),
lesson("Compare periods and trends", "LAG · LEAD · rolling averages",
  ["LAG gets a prior row in window order and LEAD gets the next one. Aggregate to one row per month before comparing month-level metrics.",
   "Growth is (current − previous) / previous. Keep the first month and a zero-baseline comparison undefined. Negative values represent a decline.",
   "A frame of two preceding rows plus the current row spans three observations. For missing months, fill a calendar spine before interpreting it as three calendar months."],
  ["Find the prior delivered order date for each customer.",`SELECT customer_id,order_id,order_date,
  LAG(order_date) OVER (PARTITION BY customer_id ORDER BY order_date,order_id) AS previous_date
FROM orders WHERE status='delivered';`],
  ["Rolling monthly orders","Return month, orders and rolling_avg rounded to two decimals for the current and previous two observed months of delivered orders. Use available rows for early months.","Count by month in a CTE before applying AVG as a window.",`WITH m AS (SELECT strftime('%Y-%m',order_date) AS month,COUNT(*) AS orders
FROM orders WHERE status='delivered' GROUP BY month)
SELECT month,orders,ROUND(AVG(orders) OVER (
  ORDER BY month ROWS BETWEEN 2 PRECEDING AND CURRENT ROW),2) AS rolling_avg FROM m;`],
  ["Days to next purchase","Return customer_id, order_id and days_to_next for delivered orders. Use date then order ID as the sequence. Keep NULL if there is no next order.","Use LEAD(order_date) inside the Julian day calculation.",`SELECT customer_id,order_id,CAST(julianday(LEAD(order_date) OVER (
  PARTITION BY customer_id ORDER BY order_date,order_id))-julianday(order_date) AS INTEGER)
  AS days_to_next FROM orders WHERE status='delivered';`],
  ["Month-over-month growth","In 20 minutes, return month, revenue and growth_pct for delivered order revenue. Compare with the previous observed month and round the rate to two decimals.","Use one CTE for totals and one to add LAG.",`WITH m AS (SELECT strftime('%Y-%m',order_date) AS month,SUM(total) AS revenue
FROM orders WHERE status='delivered' GROUP BY month),
p AS (SELECT *,LAG(revenue) OVER (ORDER BY month) AS prior FROM m)
SELECT month,revenue,ROUND(100.0*(revenue-prior)/NULLIF(prior,0),2) AS growth_pct FROM p;`]),
lesson("Deduplicate and find sequences", "ROW_NUMBER · gaps and islands · date spines",
  ["Choose a natural key and a deterministic winner before deduplicating. Keep the original IDs available so you can audit dropped records.",
   "For consecutive dates, deduplicate days first. Subtract the row sequence from each date to assign a common key to each uninterrupted run.",
   "A recursive CTE can generate a date spine. Include a clear termination condition and LEFT JOIN observations to preserve missing days."],
  ["Keep the first view event per session.",`WITH picked AS (
  SELECT *,ROW_NUMBER() OVER(PARTITION BY session_id ORDER BY event_date,event_id) AS rn
  FROM events WHERE step='view'
)
SELECT session_id,event_id,event_date FROM picked WHERE rn=1;`],
  ["One event for each step","Return session_id, step and event_id for the earliest event at each step in each session. Use event_id ascending as a tie-breaker.","Partition by both session_id and step.",`WITH r AS (SELECT *,ROW_NUMBER() OVER (
  PARTITION BY session_id,step ORDER BY event_date,event_id) AS rn FROM events)
SELECT session_id,step,event_id FROM r WHERE rn=1;`],
  ["Days with zero orders","Return day and delivered_orders for every day from April 1 through April 10, 2025.","Generate ten dates first and count matching order IDs from the LEFT JOIN.",`WITH RECURSIVE days(day) AS (VALUES('2025-04-01') UNION ALL
SELECT date(day,'+1 day') FROM days WHERE day<'2025-04-10')
SELECT day,COUNT(o.order_id) AS delivered_orders FROM days
LEFT JOIN orders o ON o.order_date=day AND o.status='delivered' GROUP BY day;`],
  ["Consecutive purchase streak","In 25 minutes, return customer_id and longest_streak in days for each customer with delivered purchases. Multiple purchases on a single day count once.","Find one group per consecutive run using date minus ROW_NUMBER, count each run, then take the maximum.",`WITH days AS (SELECT DISTINCT customer_id,order_date FROM orders WHERE status='delivered'),
islands AS (SELECT customer_id,date(order_date,'-' || ROW_NUMBER() OVER (
  PARTITION BY customer_id ORDER BY order_date) || ' days') AS block FROM days),
lengths AS (SELECT customer_id,COUNT(*) AS streak FROM islands GROUP BY customer_id,block)
SELECT customer_id,MAX(streak) AS longest_streak FROM lengths GROUP BY customer_id;`]),
lesson("Measure funnels and cohorts", "session grain · ordered conversion · retention",
  ["Funnels require a consistent entity and time window. The session funnel counts eligible views, then carts after a view, then purchases after a qualifying cart.",
   "Collapse raw events before aggregating sessions. MIN is useful for the first qualifying timestamp. A strong interview answer discusses duplicate events and ordering.",
   "Cohort retention uses the original cohort size as denominator. Distinguish signup-month cohorts from first-purchase cohorts and handle months too recent to observe."],
  ["Count each step's unique sessions.",`SELECT step,COUNT(DISTINCT session_id) AS sessions FROM events GROUP BY step;`],
  ["First-purchase cohorts","Return cohort_month and customers for customers grouped by their first delivered order month.","Find one first delivered order date per customer before grouping months.",`WITH firsts AS (SELECT customer_id,MIN(order_date) AS first_order
FROM orders WHERE status='delivered' GROUP BY customer_id)
SELECT strftime('%Y-%m',first_order) AS cohort_month,COUNT(*) AS customers
FROM firsts GROUP BY cohort_month;`],
  ["Signup month activation","By cohort_month, return cohort_size, activated and activation_pct rounded to two decimals. Activated means at least one delivered order in the signup calendar month. Include every signup cohort.","Use EXISTS as a yes/no flag per customer and aggregate it.",`WITH base AS (
 SELECT strftime('%Y-%m',signup_date) AS cohort_month,EXISTS (
   SELECT 1 FROM orders o WHERE o.customer_id=c.customer_id AND o.status='delivered'
   AND strftime('%Y-%m',o.order_date)=strftime('%Y-%m',c.signup_date)
 ) AS activated FROM customers c
)
SELECT cohort_month,COUNT(*) AS cohort_size,SUM(activated) AS activated,
 ROUND(100.0*SUM(activated)/COUNT(*),2) AS activation_pct FROM base GROUP BY cohort_month;`],
  ["Ordered view-to-purchase funnel","In 25 minutes, return one row with viewed, carted, purchased and conversion_pct rounded to two decimals. Cart time must be strictly after first view. Purchase time must be strictly after first qualifying cart.","Build eligible views, carts, and purchases in separate CTEs, then use ordered joins and count session IDs.",`WITH views AS (
 SELECT session_id,MIN(event_date) AS t FROM events WHERE step='view' GROUP BY session_id
), carts AS (
 SELECT e.session_id,MIN(e.event_date) AS t FROM events e
 JOIN views v ON v.session_id=e.session_id AND e.event_date>v.t
 WHERE e.step='cart' GROUP BY e.session_id
), purchases AS (
 SELECT e.session_id FROM events e JOIN carts c ON c.session_id=e.session_id AND e.event_date>c.t
 WHERE e.step='purchase' GROUP BY e.session_id
)
SELECT COUNT(*) AS viewed,COUNT(c.session_id) AS carted,COUNT(p.session_id) AS purchased,
 ROUND(100.0*COUNT(p.session_id)/NULLIF(COUNT(*),0),2) AS conversion_pct
FROM views v LEFT JOIN carts c ON c.session_id=v.session_id
LEFT JOIN purchases p ON p.session_id=v.session_id;`]),
lesson("Write and optimize safely", "transactions · indexes · EXPLAIN QUERY PLAN",
  ["INSERT adds rows, UPDATE edits rows and DELETE removes them. Preview the target rows with SELECT before a write. This lab runs each submission on a fresh copy of the dataset.",
   "Use BEGIN and ROLLBACK to practice changes safely. COMMIT persists the transaction within the current SQL run. CREATE INDEX adds an access path, with storage and write-maintenance cost.",
   "In SQLite, EXPLAIN QUERY PLAN reports scans and indexed searches. An index on (status, order_date) can help an equality filter on status followed by a range on order_date."],
  ["Add a composite index and see the access path.",`CREATE INDEX status_date ON orders(status,order_date);
EXPLAIN QUERY PLAN SELECT order_id,total FROM orders
WHERE status='delivered' AND order_date>='2025-05-01' AND order_date<'2025-06-01';`],
  ["Fill a missing city in a transaction","In one run, start a transaction, update customer 9's city to 'Pune', return customer_id and city for customer 9, then roll back.","The SELECT must happen before ROLLBACK.",`BEGIN;
UPDATE customers SET city='Pune' WHERE customer_id=9 AND city IS NULL;
SELECT customer_id,city FROM customers WHERE customer_id=9;
ROLLBACK;`],
  ["Stage a May extract","Create a temporary table may_orders for May 2025 delivered orders, then return its row count as delivered_orders.","Use CREATE TEMP TABLE … AS SELECT and a half-open May filter.",`CREATE TEMP TABLE may_orders AS SELECT order_id FROM orders
WHERE status='delivered' AND order_date>='2025-05-01' AND order_date<'2025-06-01';
SELECT COUNT(*) AS delivered_orders FROM may_orders;`],
  ["Index-friendly rewrite","In 15 minutes, return order_id and total for delivered orders in May 2025. Use direct range comparisons on order_date and explain the composite index you would test.","Use a lower and upper bound on the original field, then inspect the example plan.",`SELECT order_id,total FROM orders WHERE status='delivered'
AND order_date>='2025-05-01' AND order_date<'2025-06-01';`]),
lesson("Case study · sales performance", "revenue · AOV · repeat customers",
  ["Before querying, write a metric contract for revenue, orders, customers and average order value. Use delivered orders and one row per order throughout.",
   "Repeat buyer is defined here as a customer with two or more delivered orders within the analysis period. A lifetime definition would produce a different population.",
   "When a stakeholder asks why revenue changed, break revenue into order volume and basket value. Check whether product, channel or customer mix helps explain the change."],
  ["Build a channel scorecard for Q2 2025.",`SELECT channel,COUNT(*) AS orders,COUNT(DISTINCT customer_id) AS buyers,
  SUM(total) AS revenue,ROUND(AVG(total),2) AS aov
FROM orders WHERE status='delivered' AND order_date>='2025-04-01'
AND order_date<'2025-07-01' GROUP BY channel;`],
  ["New and repeat within Q2","Return one row with buyers and repeat_buyers among Q2 2025 delivered purchases.","Count orders per customer, then count customers with at least two.",`WITH b AS (SELECT customer_id,COUNT(*) AS n FROM orders WHERE status='delivered'
AND order_date>='2025-04-01' AND order_date<'2025-07-01' GROUP BY customer_id)
SELECT COUNT(*) AS buyers,SUM(CASE WHEN n>=2 THEN 1 ELSE 0 END) AS repeat_buyers FROM b;`],
  ["Channel share","Return channel, revenue and share_pct of delivered revenue across all channels, rounded to two decimals.","Sum each channel and use SUM(revenue) OVER () as the denominator.",`WITH c AS (SELECT channel,SUM(total) AS revenue FROM orders
WHERE status='delivered' GROUP BY channel)
SELECT channel,revenue,ROUND(100.0*revenue/NULLIF(SUM(revenue) OVER (),0),2) AS share_pct FROM c;`],
  ["Explain monthly revenue movement","In 25 minutes, return month, delivered_orders, revenue and aov rounded to 2 decimals for April and May 2025. Then explain which metric moved and what you would investigate next.","For each month, revenue equals delivered orders times unrounded AOV.",`SELECT strftime('%Y-%m',order_date) AS month,COUNT(*) AS delivered_orders,
 SUM(total) AS revenue,ROUND(AVG(total),2) AS aov FROM orders
WHERE status='delivered' AND order_date>='2025-04-01' AND order_date<'2025-06-01'
GROUP BY month;`]),
lesson("Case study · support operations", "SLA · backlog · time-to-close",
  ["Define the SLA for this case as closure within 24 elapsed hours for high priority and 48 for standard. Use closed cases for the closure SLA rate.",
   "Open-ticket counts answer backlog questions. To reconstruct backlog on a historical date, check whether each ticket was open at the specified instant.",
   "Report counts alongside rates. Separate the service outcome from the volume and priority mix. Compare elapsed durations with rounding only after calculating them."],
  ["Summarize closed ticket duration by priority.",`SELECT priority,COUNT(*) AS closed_tickets,
 ROUND(AVG(24*(julianday(closed_at)-julianday(opened_at))),2) AS avg_hours
FROM tickets WHERE closed_at IS NOT NULL GROUP BY priority;`],
  ["Backlog at a cutoff","Return priority and backlog at midnight at the start of June 1, 2025. Include tickets opened at or before the cutoff and open past it.","Compare closed_at with the cutoff and include NULL closures.",`SELECT priority,COUNT(*) AS backlog FROM tickets
WHERE opened_at<='2025-06-01 00:00:00'
AND (closed_at>'2025-06-01 00:00:00' OR closed_at IS NULL) GROUP BY priority;`],
  ["Tickets by customer segment","Return segment and ticket_count including all customers across segments.","LEFT JOIN customers to tickets and count ticket_id.",`SELECT c.segment,COUNT(t.ticket_id) AS ticket_count FROM customers c
LEFT JOIN tickets t ON t.customer_id=c.customer_id GROUP BY c.segment;`],
  ["Support SLA performance","In 25 minutes, return priority, closed_tickets, met_sla and sla_pct rounded to two decimals. Closed high priority tickets must close in 24 hours or less, and standard in 48 or less.","Compare closed_at against datetime(opened_at,'+24 hours') or '+48 hours'.","SELECT priority,COUNT(*) AS closed_tickets,\n SUM(CASE WHEN closed_at<=datetime(opened_at,CASE WHEN priority='high' THEN '+24 hours' ELSE '+48 hours' END) THEN 1 ELSE 0 END) AS met_sla,\n ROUND(100.0*SUM(CASE WHEN closed_at<=datetime(opened_at,CASE WHEN priority='high' THEN '+24 hours' ELSE '+48 hours' END) THEN 1 ELSE 0 END)/COUNT(*),2) AS sla_pct\nFROM tickets WHERE closed_at IS NOT NULL GROUP BY priority;"]),
lesson("Interview patterns · analyst SQL", "top N · share of total · existence",
  ["Spend your first two minutes clarifying the output grain, time period, statuses, ties and the handling of missing values. State reasonable defaults before coding.",
   "Recognize common patterns. Top N per group suggests a ranking window. All customers including zero suggests LEFT JOIN. No qualifying records suggests NOT EXISTS. Percentages need an explicit denominator.",
   "Narrate a quick validation plan. Pick one small group, verify counts by hand and describe a boundary or duplicate that your query handles."],
  ["Find each channel's highest delivered order total, including ties.",`WITH r AS (SELECT channel,order_id,total,DENSE_RANK() OVER (
  PARTITION BY channel ORDER BY total DESC) AS rn FROM orders WHERE status='delivered')
SELECT channel,order_id,total FROM r WHERE rn=1;`],
  ["Second-highest distinct price","Return second_highest_total across delivered orders. Return a single row with NULL when no second distinct value exists.","DENSE_RANK the totals then use MAX on rank 2.",`WITH r AS (SELECT total,DENSE_RANK() OVER (ORDER BY total DESC) AS rn
FROM orders WHERE status='delivered')
SELECT MAX(total) AS second_highest_total FROM r WHERE rn=2;`],
  ["Customers buying across channels","Return customer_id and channels for customers with delivered orders in at least two distinct channels.","Use COUNT(DISTINCT channel) in SELECT and HAVING.",`SELECT customer_id,COUNT(DISTINCT channel) AS channels FROM orders
WHERE status='delivered' GROUP BY customer_id HAVING COUNT(DISTINCT channel)>=2;`],
  ["First two purchases","In 25 minutes, return customer_id, order_id and purchase_number for the first two delivered orders per customer. Break date ties by smaller order_id. Customers with only one purchase should appear.","Partition by customer and use ROW_NUMBER because exactly two rows is the goal.",`WITH r AS (SELECT customer_id,order_id,ROW_NUMBER() OVER (
  PARTITION BY customer_id ORDER BY order_date,order_id) AS purchase_number
  FROM orders WHERE status='delivered')
SELECT customer_id,order_id,purchase_number FROM r WHERE purchase_number<=2;`]),
lesson("Mock interview · business analyst", "metric definitions · stakeholder questions · validation",
  ["Use this answer structure: clarify the decision, define the metric, describe the data grain, write the query, then explain what action the result supports.",
   "For an ambiguous conversion question, clarify whether the denominator is customers, sessions or product views. State whether each entity counts once and whether event order matters.",
   "A metric spike can reflect changed mix, missing records, instrumentation or a real business shift. Compare segments, data completeness and the base counts before drawing a conclusion."],
  ["Create a digital channel KPI to discuss with a product manager.",`SELECT channel,COUNT(*) AS orders,
 ROUND(100.0*SUM(CASE WHEN status='refunded' THEN 1 ELSE 0 END)/COUNT(*),2) AS refund_pct
FROM orders WHERE channel IN ('app','web') GROUP BY channel;`],
  ["Define activation aloud","Return signed_up and activated for customers who signed up in March 2025. Activated means at least one delivered order within 30 calendar days from signup, including signup day and excluding day 30.","Use EXISTS with date(signup_date,'+30 days') as the exclusive upper bound.",`SELECT COUNT(*) AS signed_up,SUM(EXISTS (
 SELECT 1 FROM orders o WHERE o.customer_id=c.customer_id AND o.status='delivered'
 AND o.order_date>=c.signup_date AND o.order_date<date(c.signup_date,'+30 days')
)) AS activated FROM customers c WHERE c.signup_date>='2025-03-01' AND c.signup_date<'2025-04-01';`],
  ["Diagnose refund rate by segment","Return segment, all_orders, refunded_orders and refund_pct rounded to two decimals. Then name one extra field you would request to investigate the root cause.","Join orders to customers at order grain. Refund rate uses every order status as the base.",`SELECT c.segment,COUNT(*) AS all_orders,
 SUM(CASE WHEN o.status='refunded' THEN 1 ELSE 0 END) AS refunded_orders,
 ROUND(100.0*SUM(CASE WHEN o.status='refunded' THEN 1 ELSE 0 END)/COUNT(*),2) AS refund_pct
FROM orders o JOIN customers c ON c.customer_id=o.customer_id GROUP BY c.segment;`],
  ["Mock · market health","In 30 minutes, return city, customers, buyers and buyer_pct rounded to two decimals for customers in the master list. Buyer means at least one delivered order in Q2 2025. Use Unknown for missing city. Explain one limitation aloud.","Assign each customer a buyer flag and group after that step. Buyer_pct is buyers divided by customers.",`WITH flags AS (SELECT COALESCE(city,'Unknown') AS city,EXISTS (
 SELECT 1 FROM orders o WHERE o.customer_id=c.customer_id AND o.status='delivered'
 AND o.order_date>='2025-04-01' AND o.order_date<'2025-07-01'
) AS buyer FROM customers c)
SELECT city,COUNT(*) AS customers,SUM(buyer) AS buyers,
 ROUND(100.0*SUM(buyer)/COUNT(*),2) AS buyer_pct FROM flags GROUP BY city;`]),
lesson("Final capstone · retention and performance", "cohort retention · dashboard QA · communication",
  ["Spend the lab building the two portfolio outputs and validating totals. Save your final query and write a short summary of the decision each metric helps make.",
   "For the mock interview, give yourself 35 minutes. Spend five clarifying definitions, twenty writing SQL, and ten checking edge cases and discussing the output.",
   "Score yourself out of ten: two for metric definitions, two for grain and joins, three for correct results, two for validation and edge cases, and one for clear interpretation."],
  ["Build a customer-level Q2 dataset for a dashboard.",`SELECT c.customer_id,c.segment,COUNT(o.order_id) AS delivered_orders,
 COALESCE(SUM(o.total),0) AS revenue
FROM customers c LEFT JOIN orders o ON o.customer_id=c.customer_id
 AND o.status='delivered' AND o.order_date>='2025-04-01' AND o.order_date<'2025-07-01'
GROUP BY c.customer_id,c.segment;`],
  ["Portfolio · monthly KPI view","Return month, buyers, delivered_orders, revenue and aov rounded to two decimals for each observed 2025 delivered-order month.","Use a distinct customer count for buyers and count all eligible order rows for delivered_orders.",`SELECT strftime('%Y-%m',order_date) AS month,COUNT(DISTINCT customer_id) AS buyers,
 COUNT(*) AS delivered_orders,SUM(total) AS revenue,ROUND(AVG(total),2) AS aov
FROM orders WHERE status='delivered' AND order_date>='2025-01-01' AND order_date<'2026-01-01'
GROUP BY month;`],
  ["Portfolio · first purchase by channel","Return channel and new_buyers attributed to the first delivered order across all dates, using ascending order_id to break same-day ties.","Use ROW_NUMBER per customer, then count rows after selecting the first.",`WITH r AS (SELECT channel,ROW_NUMBER() OVER (
 PARTITION BY customer_id ORDER BY order_date,order_id) AS rn FROM orders WHERE status='delivered')
SELECT channel,COUNT(*) AS new_buyers FROM r WHERE rn=1 GROUP BY channel;`],
  ["Final mock · next-month retention","Return cohort_month, cohort_size, retained and retention_pct rounded to two decimals. Cohort is the month of a customer's first delivered order. Retained means any delivered order in the next calendar month. Include first-purchase cohorts from January through July 2025.","Derive one row per first buyer. Compare eligible orders against the start of the next and following months, with EXISTS to avoid repeated buyers.",`WITH firsts AS (
 SELECT customer_id,date(MIN(order_date),'start of month') AS cohort_start
 FROM orders WHERE status='delivered' GROUP BY customer_id
), flags AS (
 SELECT strftime('%Y-%m',cohort_start) AS cohort_month,EXISTS (
  SELECT 1 FROM orders o WHERE o.customer_id=f.customer_id AND o.status='delivered'
   AND o.order_date>=date(f.cohort_start,'+1 month')
   AND o.order_date<date(f.cohort_start,'+2 months')
 ) AS retained FROM firsts f WHERE cohort_start>='2025-01-01' AND cohort_start<'2025-08-01'
)
SELECT cohort_month,COUNT(*) AS cohort_size,SUM(retained) AS retained,
 ROUND(100.0*SUM(retained)/COUNT(*),2) AS retention_pct FROM flags GROUP BY cohort_month;`])
);

const interviewPatterns = [
  ["Top N per group","ROW_NUMBER or DENSE_RANK","Keep one result per group or include ties. State how tied values are handled.",11],
  ["Missing or inactive entities","LEFT JOIN or NOT EXISTS","Use the qualifying condition inside the join or subquery and preserve the population.",7],
  ["Join inflation","Group before joining","Validate where each measure lives and reconcile against the original total.",10],
  ["Growth and trends","Aggregate, then LAG","State the calendar grain and how you handle missing periods.",12],
  ["Funnels and retention","One row per entity and stage","Name the denominator. Use ordered event times or cohort-relative time.",14],
  ["Stakeholder metrics","Define, calculate, validate, explain","Agree on the business definition before deciding which records qualify.",19],
];
