-- Adiciona referência ao formulário na tabela de registros
ALTER TABLE vida_registrations ADD COLUMN form_id UUID REFERENCES vida_forms(id) ON DELETE SET NULL;