package com.nexus_backend.notes.repository;

import java.time.LocalDateTime;
import java.util.UUID;

/** Lightweight list shape that deliberately omits the JSONB document and search text. */
public interface NoteListProjection {
    UUID getId();
    String getTitulo();
    UUID getPastaId();
    boolean isFavorita();
    boolean isFixada();
    LocalDateTime getArquivadaEm();
    LocalDateTime getExcluidaEm();
    LocalDateTime getCriadoEm();
    LocalDateTime getAtualizadoEm();
    long getVersao();
}
