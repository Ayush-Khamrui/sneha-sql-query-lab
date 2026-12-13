"use strict";

const schema = [
  ["customers", "customer_id, name, city, segment, signup_date"],
  ["orders", "order_id, customer_id, order_date, status, channel, total"],
  ["order_items", "order_id, product_id, qty, unit_price"],
  ["products", "product_id, name, category, list_price"],
  ["events", "event_id, session_id, customer_id, event_date, step"],
  ["tickets", "ticket_id, customer_id, opened_at, closed_at, priority"],
];

const seedSQL = `
PRAGMA foreign_keys = ON;
CREATE TABLE customers(customer_id INTEGER PRIMARY KEY, name TEXT NOT NULL, city TEXT,
  segment TEXT NOT NULL, signup_date TEXT NOT NULL);
CREATE TABLE orders(order_id INTEGER PRIMARY KEY, customer_id INTEGER NOT NULL REFERENCES customers,
  order_date TEXT NOT NULL, status TEXT NOT NULL, channel TEXT NOT NULL, total REAL NOT NULL);
CREATE TABLE products(product_id INTEGER PRIMARY KEY, name TEXT NOT NULL,
  category TEXT NOT NULL, list_price REAL NOT NULL);
CREATE TABLE order_items(order_id INTEGER REFERENCES orders, product_id INTEGER REFERENCES products,
  qty INTEGER NOT NULL, unit_price REAL NOT NULL, PRIMARY KEY(order_id, product_id));
CREATE TABLE events(event_id INTEGER PRIMARY KEY, session_id INTEGER NOT NULL,
  customer_id INTEGER NOT NULL REFERENCES customers, event_date TEXT NOT NULL, step TEXT NOT NULL);
CREATE TABLE tickets(ticket_id INTEGER PRIMARY KEY, customer_id INTEGER NOT NULL REFERENCES customers,
  opened_at TEXT NOT NULL, closed_at TEXT, priority TEXT NOT NULL);

WITH RECURSIVE n(i) AS (VALUES(1) UNION ALL SELECT i+1 FROM n WHERE i < 72)
INSERT INTO customers SELECT i, 'Customer ' || printf('%02d',i),
  CASE WHEN i%9=0 THEN NULL ELSE CASE i%4 WHEN 0 THEN 'Kolkata' WHEN 1 THEN 'Pune'
    WHEN 2 THEN 'Hyderabad' ELSE 'Bhopal' END END,
  CASE WHEN i%5=0 THEN 'Business' ELSE 'Consumer' END,
  date('2025-01-01','+' || ((i*7)%175) || ' days') FROM n;
INSERT INTO products VALUES (1,'Notebook','Office',120),(2,'Desk lamp','Home',790),
  (3,'Marker set','Office',180),(4,'Mouse','Electronics',640),(5,'USB hub','Electronics',980),
  (6,'Mug','Home',250),(7,'File folder','Office',90),(8,'Desk mat','Home',340);

WITH RECURSIVE n(i) AS (VALUES(1) UNION ALL SELECT i+1 FROM n WHERE i < 300)
INSERT INTO orders SELECT i, c.customer_id,
  date(c.signup_date,'+' || ((i*13)%148) || ' days'),
  CASE WHEN i%10=0 THEN 'cancelled' WHEN i%13=0 THEN 'refunded' ELSE 'delivered' END,
  CASE i%3 WHEN 0 THEN 'web' WHEN 1 THEN 'app' ELSE 'store' END, 0
FROM n JOIN customers c ON c.customer_id = ((i*11 + i/29)%62)+1;
INSERT INTO order_items SELECT order_id, p.product_id, (order_id%3)+1, p.list_price
FROM orders JOIN products p ON p.product_id = (order_id%8)+1;
INSERT INTO order_items SELECT order_id, p.product_id, 1, p.list_price
FROM orders JOIN products p ON p.product_id = ((order_id+3)%8)+1 WHERE order_id%4=0;
UPDATE orders SET total=(SELECT SUM(qty*unit_price) FROM order_items
  WHERE order_items.order_id=orders.order_id);

WITH RECURSIVE n(i) AS (VALUES(1) UNION ALL SELECT i+1 FROM n WHERE i < 180)
INSERT INTO events SELECT i*10+1, i, (i%72)+1,
  datetime('2025-04-01 08:00','+' || (i%80) || ' days'), 'view' FROM n;
INSERT INTO events SELECT event_id+1,session_id,customer_id,datetime(event_date,'+2 minutes'),'cart'
  FROM events WHERE step='view' AND session_id%3<>0;
INSERT INTO events SELECT event_id+1,session_id,customer_id,datetime(event_date,'+3 minutes'),'purchase'
  FROM events WHERE step='cart' AND session_id%5<>0;
INSERT INTO events SELECT event_id+4,session_id,customer_id,datetime(event_date,'+1 minute'),'view'
  FROM events WHERE step='view' AND session_id%7=0;

WITH RECURSIVE n(i) AS (VALUES(1) UNION ALL SELECT i+1 FROM n WHERE i < 85)
INSERT INTO tickets SELECT i, (i%68)+1, datetime('2025-04-01 09:00','+' || i || ' days'),
  CASE WHEN i%7=0 THEN NULL
       ELSE datetime('2025-04-01 09:00','+' || i || ' days','+' || ((i*7)%95+1) || ' hours') END,
  CASE WHEN i%4=0 THEN 'high' ELSE 'standard' END FROM n;
`;
