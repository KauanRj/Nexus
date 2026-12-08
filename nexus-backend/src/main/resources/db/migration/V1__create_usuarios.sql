
CREATE TABLE usuarios (
    id UUID PRIMARY KEY,

    nome VARCHAR(120) NOT NULL,

    email VARCHAR(180) NOT NULL,

    senha VARCHAR(255) NOT NULL,

    foto_perfil VARCHAR(500),

    ativo BOOLEAN NOT NULL DEFAULT TRUE,

    criado_em TIMESTAMP NOT NULL,

    atualizado_em TIMESTAMP NOT NULL,

    CONSTRAINT uk_usuarios_email UNIQUE (email)
);

CREATE INDEX idx_usuarios_ativo
    ON usuarios (ativo);
