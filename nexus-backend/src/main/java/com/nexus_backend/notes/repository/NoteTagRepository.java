package com.nexus_backend.notes.repository;

import com.nexus_backend.notes.model.NoteTag;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface NoteTagRepository extends JpaRepository<NoteTag, UUID> {
    Optional<NoteTag> findByIdAndUsuario_Id(UUID id, UUID usuarioId);
    List<NoteTag> findAllByUsuario_IdOrderByNomeAscIdAsc(UUID usuarioId);
    boolean existsByUsuario_IdAndNomeIgnoreCase(UUID usuarioId, String nome);
    List<NoteTag> findAllByUsuario_IdAndIdIn(UUID usuarioId, java.util.Collection<UUID> ids);
}
