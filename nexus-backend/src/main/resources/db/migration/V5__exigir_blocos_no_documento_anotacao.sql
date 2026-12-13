ALTER TABLE notes
    DROP CONSTRAINT ck_notes_documento_blocos;

ALTER TABLE notes
    ADD CONSTRAINT ck_notes_documento_blocos
    CHECK (documento ? 'blocks' AND jsonb_typeof(documento -> 'blocks') = 'array');
