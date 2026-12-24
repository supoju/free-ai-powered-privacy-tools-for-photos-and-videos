ALTER TABLE subscriptions ADD COLUMN billing_order_id TEXT;

-- Backfill only where a single provider subscription could have made the grant.
-- A later verified settlement can bind any remaining entitlement.
UPDATE subscriptions AS s
SET billing_order_id = (
  SELECT o.id FROM billing_orders o
  WHERE o.owner = s.user_sub AND o.tier = s.plan AND o.state = 'active'
    AND o.subscription IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM billing_orders other
      WHERE other.owner = o.owner AND other.subscription IS NOT NULL AND other.id <> o.id
    )
)
WHERE s.user_sub LIKE 'guest:%';
