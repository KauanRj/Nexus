package com.nexus_backend.notes.model;

import com.nexus_backend.user.model.Usuario;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.LocalDateTime;
import java.util.UUID;

/** Explicit association model; ownership consistency is enforced by composite database FKs. */
@Entity
@Table(name = "note_tag_links")
public class NoteTagLink {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false, updatable = false)
    private Usuario usuario;

    @Column(name = "note_id", nullable = false, updatable = false)
    private UUID noteId;

    @Column(name = "tag_id", nullable = false, updatable = false)
    private UUID tagId;

    @Column(name = "criado_em", nullable = false, updatable = false)
    private LocalDateTime criadoEm;

    protected NoteTagLink() {}

    public NoteTagLink(Usuario usuario, UUID noteId, UUID tagId) {
        this.usuario = usuario;
        this.noteId = noteId;
        this.tagId = tagId;
        this.criadoEm = LocalDateTime.now();
    }

    public UUID getId() { return id; }
    public Usuario getUsuario() { return usuario; }
    public UUID getNoteId() { return noteId; }
    public UUID getTagId() { return tagId; }
    public LocalDateTime getCriadoEm() { return criadoEm; }
}
