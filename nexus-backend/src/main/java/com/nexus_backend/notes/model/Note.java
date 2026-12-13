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
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "notes")
public class Note {

    public static final int CURRENT_DOCUMENT_FORMAT_VERSION = 1;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false, updatable = false)
    private Usuario usuario;

    // The database enforces that this folder belongs to the same usuario_id.
    @Column(name = "pasta_id")
    private UUID pastaId;

    @Column(nullable = false, length = 200)
    private String titulo = "";

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "documento", nullable = false, columnDefinition = "jsonb")
    private Map<String, Object> documento;

    @Column(name = "versao_formato", nullable = false)
    private int versaoFormato = CURRENT_DOCUMENT_FORMAT_VERSION;

    @Column(name = "texto_pesquisa", nullable = false, columnDefinition = "text")
    private String textoPesquisa = "";

    @Column(nullable = false)
    private boolean favorita;

    @Column(nullable = false)
    private boolean fixada;

    @Column(name = "arquivada_em")
    private LocalDateTime arquivadaEm;

    @Column(name = "excluida_em")
    private LocalDateTime excluidaEm;

    @Column(name = "origem_local_id", length = 180, updatable = false)
    private String origemLocalId;

    @Column(name = "criado_em", nullable = false, updatable = false)
    private LocalDateTime criadoEm;

    @Column(name = "atualizado_em", nullable = false)
    private LocalDateTime atualizadoEm;

    @Version
    @Column(name = "versao", nullable = false)
    private long versao;

    public Note() {
    }

    @PrePersist
    protected void aoCriar() {
        LocalDateTime agora = LocalDateTime.now();
        criadoEm = agora;
        atualizadoEm = agora;
        if (titulo == null) titulo = "";
        if (textoPesquisa == null) textoPesquisa = "";
        if (versaoFormato < 1) versaoFormato = CURRENT_DOCUMENT_FORMAT_VERSION;
        if (documento == null) documento = Map.of("blocks", List.of());
    }

    @PreUpdate
    protected void aoAtualizar() {
        atualizadoEm = LocalDateTime.now();
    }

    public UUID getId() { return id; }
    public Usuario getUsuario() { return usuario; }
    public void setUsuario(Usuario usuario) { this.usuario = usuario; }
    public UUID getPastaId() { return pastaId; }
    public void setPastaId(UUID pastaId) { this.pastaId = pastaId; }
    public String getTitulo() { return titulo; }
    public void setTitulo(String titulo) { this.titulo = titulo; }
    public Map<String, Object> getDocumento() { return documento; }
    public void setDocumento(Map<String, Object> documento) { this.documento = documento; }
    public int getVersaoFormato() { return versaoFormato; }
    public void setVersaoFormato(int versaoFormato) { this.versaoFormato = versaoFormato; }
    public String getTextoPesquisa() { return textoPesquisa; }
    public void setTextoPesquisa(String textoPesquisa) { this.textoPesquisa = textoPesquisa; }
    public boolean isFavorita() { return favorita; }
    public void setFavorita(boolean favorita) { this.favorita = favorita; }
    public boolean isFixada() { return fixada; }
    public void setFixada(boolean fixada) { this.fixada = fixada; }
    public LocalDateTime getArquivadaEm() { return arquivadaEm; }
    public void setArquivadaEm(LocalDateTime arquivadaEm) { this.arquivadaEm = arquivadaEm; }
    public LocalDateTime getExcluidaEm() { return excluidaEm; }
    public void setExcluidaEm(LocalDateTime excluidaEm) { this.excluidaEm = excluidaEm; }
    public void marcarAlteracao() { this.atualizadoEm = LocalDateTime.now(); }
    public String getOrigemLocalId() { return origemLocalId; }
    public void setOrigemLocalId(String origemLocalId) { this.origemLocalId = origemLocalId; }
    public LocalDateTime getCriadoEm() { return criadoEm; }
    public LocalDateTime getAtualizadoEm() { return atualizadoEm; }
    public long getVersao() { return versao; }
}
