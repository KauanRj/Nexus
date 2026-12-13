package com.nexus_backend.notes.repository;

import java.time.LocalDateTime;
import java.util.UUID;

/** Listing projection including a derived preview but never the JSONB document. */
public interface NoteSummaryProjection {
    UUID getId();
    String getTitulo();
    String getPreview();
    UUID getPastaId();
    boolean isFavorita();
    boolean isFixada();
    LocalDateTime getArquivadaEm();
    LocalDateTime getExcluidaEm();
    LocalDateTime getCriadoEm();
    LocalDateTime getAtualizadoEm();
    long getVersao();
}
