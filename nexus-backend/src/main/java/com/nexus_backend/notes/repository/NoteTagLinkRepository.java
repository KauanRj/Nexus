package com.nexus_backend.notes.repository;

import com.nexus_backend.notes.model.NoteTagLink;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface NoteTagLinkRepository extends JpaRepository<NoteTagLink, UUID> {
    List<NoteTagLink> findAllByUsuario_IdAndNoteId(UUID usuarioId, UUID noteId);
    boolean existsByUsuario_IdAndNoteIdAndTagId(UUID usuarioId, UUID noteId, UUID tagId);
    long deleteByUsuario_IdAndNoteIdAndTagId(UUID usuarioId, UUID noteId, UUID tagId);
    long deleteAllByUsuario_IdAndNoteId(UUID usuarioId, UUID noteId);
    List<NoteTagLink> findAllByUsuario_IdAndTagId(UUID usuarioId, UUID tagId);
    List<NoteTagLink> findAllByUsuario_IdAndNoteIdIn(UUID usuarioId, java.util.Collection<UUID> noteIds);
    long deleteAllByUsuario_IdAndTagId(UUID usuarioId, UUID tagId);
}
