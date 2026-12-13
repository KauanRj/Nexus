CREATE TABLE note_folders (
    id UUID PRIMARY KEY,
    usuario_id UUID NOT NULL,
    nome VARCHAR(100) NOT NULL,
    criado_em TIMESTAMP NOT NULL,
    atualizado_em TIMESTAMP NOT NULL,
    CONSTRAINT fk_note_folders_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    CONSTRAINT ck_note_folders_nome
        CHECK (length(btrim(nome)) BETWEEN 1 AND 100),
    CONSTRAINT uk_note_folders_id_usuario UNIQUE (id, usuario_id)
);

CREATE UNIQUE INDEX uk_note_folders_usuario_nome
    ON note_folders (usuario_id, lower(nome));

CREATE INDEX idx_note_folders_usuario_criado
    ON note_folders (usuario_id, criado_em, id);

CREATE TABLE note_tags (
    id UUID PRIMARY KEY,
    usuario_id UUID NOT NULL,
    nome VARCHAR(100) NOT NULL,
    criado_em TIMESTAMP NOT NULL,
    atualizado_em TIMESTAMP NOT NULL,
    CONSTRAINT fk_note_tags_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    CONSTRAINT ck_note_tags_nome
        CHECK (length(btrim(nome)) BETWEEN 1 AND 100),
    CONSTRAINT uk_note_tags_id_usuario UNIQUE (id, usuario_id)
);

CREATE UNIQUE INDEX uk_note_tags_usuario_nome
    ON note_tags (usuario_id, lower(nome));

CREATE INDEX idx_note_tags_usuario_criado
    ON note_tags (usuario_id, criado_em, id);

CREATE TABLE notes (
    id UUID PRIMARY KEY,
    usuario_id UUID NOT NULL,
    pasta_id UUID,
    titulo VARCHAR(200) NOT NULL DEFAULT '',
    documento JSONB NOT NULL DEFAULT '{"blocks":[]}'::jsonb,
    versao_formato INTEGER NOT NULL DEFAULT 1,
    texto_pesquisa TEXT NOT NULL DEFAULT '',
    favorita BOOLEAN NOT NULL DEFAULT FALSE,
    fixada BOOLEAN NOT NULL DEFAULT FALSE,
    arquivada_em TIMESTAMP,
    excluida_em TIMESTAMP,
    origem_local_id VARCHAR(180),
    criado_em TIMESTAMP NOT NULL,
    atualizado_em TIMESTAMP NOT NULL,
    versao BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT fk_notes_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    CONSTRAINT fk_notes_pasta_usuario
        FOREIGN KEY (pasta_id, usuario_id)
        REFERENCES note_folders(id, usuario_id),
    CONSTRAINT ck_notes_versao_formato CHECK (versao_formato >= 1),
    CONSTRAINT ck_notes_documento_objeto CHECK (jsonb_typeof(documento) = 'object'),
    CONSTRAINT ck_notes_documento_blocos CHECK (jsonb_typeof(documento -> 'blocks') = 'array'),
    CONSTRAINT ck_notes_titulo_length CHECK (length(titulo) <= 200),
    CONSTRAINT ck_notes_origem_local_length CHECK (origem_local_id IS NULL OR length(origem_local_id) BETWEEN 1 AND 180),
    CONSTRAINT uk_notes_id_usuario UNIQUE (id, usuario_id),
    CONSTRAINT uk_notes_usuario_origem UNIQUE (usuario_id, origem_local_id)
);

CREATE INDEX idx_notes_ativas_usuario_atualizado
    ON notes (usuario_id, atualizado_em DESC, id)
    WHERE arquivada_em IS NULL AND excluida_em IS NULL;

CREATE INDEX idx_notes_ativas_usuario_pasta_atualizado
    ON notes (usuario_id, pasta_id, atualizado_em DESC, id)
    WHERE pasta_id IS NOT NULL AND arquivada_em IS NULL AND excluida_em IS NULL;

CREATE INDEX idx_notes_favoritas_usuario_atualizado
    ON notes (usuario_id, atualizado_em DESC, id)
    WHERE favorita AND arquivada_em IS NULL AND excluida_em IS NULL;

CREATE INDEX idx_notes_fixadas_usuario_atualizado
    ON notes (usuario_id, atualizado_em DESC, id)
    WHERE fixada AND arquivada_em IS NULL AND excluida_em IS NULL;

CREATE INDEX idx_notes_arquivadas_usuario_atualizado
    ON notes (usuario_id, atualizado_em DESC, id)
    WHERE arquivada_em IS NOT NULL AND excluida_em IS NULL;

CREATE INDEX idx_notes_lixeira_usuario_atualizado
    ON notes (usuario_id, atualizado_em DESC, id)
    WHERE excluida_em IS NOT NULL;

CREATE TABLE note_tag_links (
    id UUID PRIMARY KEY,
    usuario_id UUID NOT NULL,
    note_id UUID NOT NULL,
    tag_id UUID NOT NULL,
    criado_em TIMESTAMP NOT NULL,
    CONSTRAINT fk_note_tag_links_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    CONSTRAINT fk_note_tag_links_note_usuario
        FOREIGN KEY (note_id, usuario_id) REFERENCES notes(id, usuario_id) ON DELETE CASCADE,
    CONSTRAINT fk_note_tag_links_tag_usuario
        FOREIGN KEY (tag_id, usuario_id) REFERENCES note_tags(id, usuario_id) ON DELETE CASCADE,
    CONSTRAINT uk_note_tag_links_note_tag UNIQUE (note_id, tag_id)
);

CREATE INDEX idx_note_tag_links_usuario_tag
    ON note_tag_links (usuario_id, tag_id, note_id);
