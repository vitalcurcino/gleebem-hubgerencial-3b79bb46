-- Adicionar campos de tipo de contato e feedback na tabela cs_contact_logs
ALTER TABLE cs_contact_logs
ADD COLUMN contact_type TEXT CHECK (contact_type IN ('presencial', 'ligacao', 'whatsapp')),
ADD COLUMN contact_sentiment TEXT CHECK (contact_sentiment IN ('muito_positivo', 'positivo', 'neutro', 'negativo', 'muito_negativo')),
ADD COLUMN feedback_notes TEXT;