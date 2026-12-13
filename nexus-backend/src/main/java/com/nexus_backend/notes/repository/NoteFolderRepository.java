package com.nexus_backend.notes.repository;

import com.nexus_backend.notes.model.NoteFolder;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface NoteFolderRepository extends JpaRepository<NoteFolder, UUID> {
    Optional<NoteFolder> findByIdAndUsuario_Id(UUID id, UUID usuarioId);
    List<NoteFolder> findAllByUsuario_IdOrderByCriadoEmAscIdAsc(UUID usuarioId);
    boolean existsByUsuario_IdAndNomeIgnoreCase(UUID usuarioId, String nome);
}
