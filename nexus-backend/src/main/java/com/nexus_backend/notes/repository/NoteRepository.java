package com.nexus_backend.notes.repository;

import com.nexus_backend.notes.model.Note;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface NoteRepository extends JpaRepository<Note, UUID> {

    Optional<Note> findByIdAndUsuario_Id(UUID id, UUID usuarioId);

    Page<NoteListProjection> findByUsuario_IdAndArquivadaEmIsNullAndExcluidaEmIsNull(
            UUID usuarioId, Pageable pageable);

    Page<NoteListProjection> findByUsuario_IdAndPastaIdAndArquivadaEmIsNullAndExcluidaEmIsNull(
            UUID usuarioId, UUID pastaId, Pageable pageable);

    Page<NoteListProjection> findByUsuario_IdAndFavoritaTrueAndArquivadaEmIsNullAndExcluidaEmIsNull(
            UUID usuarioId, Pageable pageable);

    Page<NoteListProjection> findByUsuario_IdAndFixadaTrueAndArquivadaEmIsNullAndExcluidaEmIsNull(
            UUID usuarioId, Pageable pageable);

    Page<NoteListProjection> findByUsuario_IdAndArquivadaEmIsNotNullAndExcluidaEmIsNull(
            UUID usuarioId, Pageable pageable);

    Page<NoteListProjection> findByUsuario_IdAndExcluidaEmIsNotNull(UUID usuarioId, Pageable pageable);

    Optional<Note> findByUsuario_IdAndOrigemLocalId(UUID usuarioId, String origemLocalId);

    @Query("""
            select n.id as id, n.titulo as titulo, n.pastaId as pastaId,
                   n.favorita as favorita, n.fixada as fixada,
                   n.arquivadaEm as arquivadaEm, n.excluidaEm as excluidaEm,
                   n.criadoEm as criadoEm, n.atualizadoEm as atualizadoEm,
                   n.versao as versao
              from Note n
             where n.usuario.id = :usuarioId
               and n.arquivadaEm is null and n.excluidaEm is null
               and (lower(n.titulo) like lower(concat('%', :termo, '%'))
                 or lower(n.textoPesquisa) like lower(concat('%', :termo, '%')))
            """)
    Page<NoteListProjection> pesquisarAtivas(
            @Param("usuarioId") UUID usuarioId,
            @Param("termo") String termo,
            Pageable pageable);
}
