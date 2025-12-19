-- Add service_key column to margin_supplier_costs
-- This maps each supplier to the corresponding service key in the servicos JSON
-- NULL means use total vidas (like Doc24 for telemedicine)
ALTER TABLE margin_supplier_costs ADD COLUMN IF NOT EXISTS service_key TEXT;

-- Set the service keys for existing suppliers
UPDATE margin_supplier_costs SET service_key = CASE 
  WHEN supplier_name = 'DOC24' THEN NULL  -- Total de vidas (telemedicina)
  WHEN supplier_name = 'Einstein' THEN 'EINSTEIN'
  WHEN supplier_name = 'Checkup' THEN 'CHECKUP'
  WHEN supplier_name = 'Sulamérica' THEN 'SEGURO'
  WHEN supplier_name = 'Odontosystem' THEN 'ODONTO'
  ELSE NULL
END;