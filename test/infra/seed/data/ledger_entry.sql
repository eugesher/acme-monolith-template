INSERT INTO ledger_entry (
  id,
  operation_key,
  subject_type,
  subject_id,
  action,
  actor_type,
  actor_id,
  payload,
  correlation_id,
  occurred_at,
  recorded_at
)
VALUES
  (
    400,
    'product-created:100',
    'product',
    '100',
    'product-created',
    'staff-user',
    '2',
    '{"sku": "SKU-0001", "name": "Seeded reference product"}',
    '5eed0000-0000-4000-8000-000000000001',
    '2026-01-01 00:00:00.000',
    '2026-01-01 00:00:00.000'
  ),
  (
    401,
    'product-created:101',
    'product',
    '101',
    'product-created',
    'staff-user',
    '2',
    '{"sku": "SKU-0002", "name": "Seeded draft product"}',
    '5eed0000-0000-4000-8000-000000000001',
    '2026-01-01 00:00:00.000',
    '2026-01-01 00:00:00.000'
  );
