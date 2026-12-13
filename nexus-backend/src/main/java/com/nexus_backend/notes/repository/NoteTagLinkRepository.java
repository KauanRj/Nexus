package com.nexus_backend.notes.repository;

import com.nexus_backend.notes.model.NoteTagLink;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface NoteTagLinkRepository extends JpaRepository<NoteTagLink, UUID> {
    List<NoteTagLink> findAllByUsuario_IdAndNoteId(UUID usuarioId, UUID noteId);
    boolean existsByUsuario_IdAndNoteIdAndTagId(UUID usuarioId, UUID noteId, UUID tagId);
    long deleteByUsuario_IdAndNoteIdAndTagId(UUID usuarioId, UUID noteId, UUID tagId);
}
