
CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY,

    token VARCHAR(500) NOT NULL UNIQUE,

    usuario_id UUID NOT NULL,

    expira_em TIMESTAMP NOT NULL,

    revogado BOOLEAN NOT NULL DEFAULT FALSE,

    criado_em TIMESTAMP NOT NULL,

    CONSTRAINT fk_refresh_tokens_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios(id)
        ON DELETE CASCADE
);

CREATE INDEX idx_refresh_tokens_usuario
    ON refresh_tokens(usuario_id);

CREATE INDEX idx_refresh_tokens_expira
    ON refresh_tokens(expira_em);
