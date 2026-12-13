package com.nexus_backend.notes.repository;

import com.nexus_backend.notes.model.Note;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.List;
import java.util.UUID;

public interface NoteRepository extends JpaRepository<Note, UUID> {

    Optional<Note> findByIdAndUsuario_Id(UUID id, UUID usuarioId);
    List<Note> findAllByUsuario_IdAndIdIn(UUID usuarioId, java.util.Collection<UUID> ids);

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

    @Query(value = """
            select n.id as id, n.titulo as titulo, n.pastaId as pastaId,
                   substring(n.textoPesquisa, 1, 180) as preview,
                   n.favorita as favorita, n.fixada as fixada,
                   n.arquivadaEm as arquivadaEm, n.excluidaEm as excluidaEm,
                   n.criadoEm as criadoEm, n.atualizadoEm as atualizadoEm,
                   n.versao as versao
              from Note n
             where n.usuario.id = :usuarioId
               and (:state = 'trash' and n.excluidaEm is not null
                    or :state = 'archived' and n.excluidaEm is null and n.arquivadaEm is not null
                    or :state = 'active' and n.excluidaEm is null and n.arquivadaEm is null)
               and (:query is null or :query = '' or lower(n.titulo) like concat('%', lower(:query), '%')
                    or lower(n.textoPesquisa) like concat('%', lower(:query), '%'))
               and (:folderId is null or n.pastaId = :folderId)
               and (:favorite is null or n.favorita = :favorite)
               and (:pinned is null or n.fixada = :pinned)
               and (:tagId is null or exists (select l.id from NoteTagLink l where l.usuario.id = :usuarioId
                    and l.noteId = n.id and l.tagId = :tagId))
            """,
            countQuery = """
            select count(n.id) from Note n
             where n.usuario.id = :usuarioId
               and (:state = 'trash' and n.excluidaEm is not null
                    or :state = 'archived' and n.excluidaEm is null and n.arquivadaEm is not null
                    or :state = 'active' and n.excluidaEm is null and n.arquivadaEm is null)
               and (:query is null or :query = '' or lower(n.titulo) like concat('%', lower(:query), '%')
                    or lower(n.textoPesquisa) like concat('%', lower(:query), '%'))
               and (:folderId is null or n.pastaId = :folderId)
               and (:favorite is null or n.favorita = :favorite)
               and (:pinned is null or n.fixada = :pinned)
               and (:tagId is null or exists (select l.id from NoteTagLink l where l.usuario.id = :usuarioId
                    and l.noteId = n.id and l.tagId = :tagId))
            """)
    Page<NoteSummaryProjection> listar(@Param("usuarioId") UUID usuarioId, @Param("state") String state,
            @Param("query") String query, @Param("folderId") UUID folderId,
            @Param("tagId") UUID tagId, @Param("favorite") Boolean favorite,
            @Param("pinned") Boolean pinned, Pageable pageable);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update Note n set n.pastaId = null, n.atualizadoEm = CURRENT_TIMESTAMP, n.versao = n.versao + 1 where n.usuario.id = :usuarioId and n.pastaId = :folderId")
    int desvincularPasta(@Param("usuarioId") UUID usuarioId, @Param("folderId") UUID folderId);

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
