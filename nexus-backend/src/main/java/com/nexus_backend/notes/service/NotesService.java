package com.nexus_backend.notes.service;

import com.nexus_backend.notes.dto.NoteDtos.*;
import com.nexus_backend.notes.exception.*;
import com.nexus_backend.notes.model.*;
import com.nexus_backend.notes.repository.*;
import com.nexus_backend.user.model.Usuario;
import com.nexus_backend.user.repository.UsuarioRepository;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import tools.jackson.databind.JsonNode;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class NotesService {
    private final NoteRepository notes;
    private final NoteFolderRepository folders;
    private final NoteTagRepository tags;
    private final NoteTagLinkRepository links;
    private final UsuarioRepository usuarios;
    private final NoteDocumentValidator validator;

    public NotesService(NoteRepository notes, NoteFolderRepository folders, NoteTagRepository tags,
                        NoteTagLinkRepository links, UsuarioRepository usuarios, NoteDocumentValidator validator) {
        this.notes = notes; this.folders = folders; this.tags = tags; this.links = links;
        this.usuarios = usuarios; this.validator = validator;
    }

    @Transactional
    public NoteResponse criar(UUID ownerId, CreateNoteRequest request) {
        Usuario owner = usuario(ownerId);
        int format = request.formatVersion() == null ? Note.CURRENT_DOCUMENT_FORMAT_VERSION : request.formatVersion();
        var doc = validator.validate(format, request.document() == null ? Map.of("blocks", List.of()) : request.document());
        validarPasta(ownerId, request.folderId());
        Note note = new Note(); note.setUsuario(owner); note.setTitulo(cleanTitle(request.title()));
        note.setDocumento(doc.document()); note.setVersaoFormato(format); note.setTextoPesquisa(searchText(request.title(), doc.searchableText()));
        note.setPastaId(request.folderId()); notes.saveAndFlush(note);
        if (request.tagIds() != null) setTags(ownerId, note, request.tagIds());
        return response(note, ownerId);
    }

    @Transactional(readOnly = true)
    public NoteResponse obter(UUID ownerId, UUID id) { return response(note(ownerId,id), ownerId); }

    @Transactional(readOnly = true)
    public PageResponse<NoteSummaryResponse> listar(UUID ownerId, String q, UUID folderId, UUID tagId,
            Boolean favorite, Boolean pinned, String state, int page, int size, String sort, String direction) {
        String normalizedState = state == null ? "active" : state.toLowerCase(Locale.ROOT);
        if (!Set.of("active", "archived", "trash").contains(normalizedState)) throw new NoteRequestValidationException("O estado solicitado é inválido.");
        int safePage = Math.max(0,page), safeSize = Math.min(100, Math.max(1,size));
        String sortField = switch (sort == null ? "updatedAt" : sort) {
            case "title" -> "titulo"; case "createdAt" -> "criadoEm"; case "updatedAt" -> "atualizadoEm";
            default -> throw new NoteRequestValidationException("O campo de ordenação é inválido.");
        };
        Sort.Direction dir = "asc".equalsIgnoreCase(direction) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Order.desc("fixada"), new Sort.Order(dir,sortField), Sort.Order.asc("id")));
        Page<NoteSummaryProjection> results = notes.listar(ownerId, normalizedState, normalizeQuery(q), folderId, tagId, favorite, pinned, pageable);
        Map<UUID,List<UUID>> tagsByNote = new HashMap<>();
        List<UUID> noteIds = results.getContent().stream().map(NoteSummaryProjection::getId).toList();
        if (!noteIds.isEmpty()) {
            links.findAllByUsuario_IdAndNoteIdIn(ownerId, noteIds).forEach(link ->
                    tagsByNote.computeIfAbsent(link.getNoteId(), ignored -> new ArrayList<>()).add(link.getTagId()));
        }
        List<NoteSummaryResponse> items = results.getContent().stream().map(p -> new NoteSummaryResponse(p.getId(), p.getTitulo(), p.getPreview(), p.getPastaId(),
                tagsByNote.getOrDefault(p.getId(), List.of()).stream().sorted().toList(), p.isFavorita(),p.isFixada(),p.getArquivadaEm(),p.getExcluidaEm(),p.getCriadoEm(),p.getAtualizadoEm(),p.getVersao())).toList();
        return new PageResponse<>(items, results.getNumber(), results.getSize(), results.getTotalElements(), results.getTotalPages());
    }

    @Transactional
    public NoteResponse atualizar(UUID ownerId, UUID id, long expected, UpdateNoteRequest request) {
        Note n = checked(ownerId,id,expected); boolean changed = false;
        if (request.title() != null) { String t=cleanTitle(request.title()); if(!t.equals(n.getTitulo())) { n.setTitulo(t); changed=true; } }
        if (request.favorite() != null && request.favorite() != n.isFavorita()) { n.setFavorita(request.favorite()); changed=true; }
        if (request.pinned() != null && request.pinned() != n.isFixada()) { n.setFixada(request.pinned()); changed=true; }
        if (request.folderId() != null) {
            JsonNode node=request.folderId(); UUID folder = node.isNull() ? null : parseUuid(node);
            validarPasta(ownerId,folder);
            if (!Objects.equals(folder,n.getPastaId())) { n.setPastaId(folder); changed=true; }
        }
        if(changed) { n.setTextoPesquisa(searchText(n.getTitulo(), validator.validate(n.getVersaoFormato(),n.getDocumento()).searchableText())); n.marcarAlteracao(); notes.flush(); }
        return response(n,ownerId);
    }

    @Transactional
    public NoteResponse atualizarConteudo(UUID ownerId, UUID id, long expected, UpdateContentRequest request) {
        Note n=checked(ownerId,id,expected); var valid=validator.validate(request.formatVersion()==null?n.getVersaoFormato():request.formatVersion(),request.document());
        int format=request.formatVersion()==null?n.getVersaoFormato():request.formatVersion();
        if(format!=n.getVersaoFormato() || !Objects.equals(n.getDocumento(),valid.document())) {
            n.setDocumento(valid.document()); n.setVersaoFormato(format); n.setTextoPesquisa(searchText(n.getTitulo(),valid.searchableText())); n.marcarAlteracao(); notes.flush();
        }
        return response(n,ownerId);
    }

    @Transactional public NoteResponse arquivar(UUID owner, UUID id,long expected) { Note n=checked(owner,id,expected); if(n.getExcluidaEm()!=null) throw state("Não é possível arquivar uma anotação na lixeira."); if(n.getArquivadaEm()==null){ n.setArquivadaEm(LocalDateTime.now()); n.marcarAlteracao(); notes.flush(); } return response(n,owner); }
    @Transactional public NoteResponse desarquivar(UUID owner, UUID id,long expected) { Note n=checked(owner,id,expected); if(n.getExcluidaEm()!=null) throw state("Restaure a anotação antes de desarquivá-la."); if(n.getArquivadaEm()!=null){n.setArquivadaEm(null);n.marcarAlteracao();notes.flush();}return response(n,owner); }
    @Transactional public NoteResponse lixeira(UUID owner, UUID id,long expected) { Note n=checked(owner,id,expected); if(n.getExcluidaEm()==null){ n.setExcluidaEm(LocalDateTime.now()); n.marcarAlteracao(); notes.flush(); } return response(n,owner); }
    @Transactional public NoteResponse restaurar(UUID owner, UUID id,long expected) { Note n=checked(owner,id,expected); if(n.getExcluidaEm()==null) throw state("A anotação não está na lixeira."); n.setExcluidaEm(null); n.marcarAlteracao(); notes.flush(); return response(n,owner); }
    @Transactional public void excluirPermanentemente(UUID owner,UUID id,long expected) { Note n=checked(owner,id,expected); if(n.getExcluidaEm()==null) throw state("A exclusão permanente exige que a anotação esteja na lixeira."); links.deleteAllByUsuario_IdAndNoteId(owner,id); notes.delete(n); }

    @Transactional
    public NoteResponse duplicar(UUID owner,UUID id,long expected) {
        Note source=checked(owner,id,expected); Usuario user=source.getUsuario();
        Note copy=new Note(); copy.setUsuario(user); copy.setTitulo(source.getTitulo().isBlank()?"":"Cópia de "+source.getTitulo());
        copy.setDocumento(source.getDocumento()); copy.setVersaoFormato(source.getVersaoFormato()); copy.setTextoPesquisa(source.getTextoPesquisa());
        UUID folder=source.getPastaId(); if(folder!=null && folders.findByIdAndUsuario_Id(folder,owner).isEmpty()) folder=null;
        copy.setPastaId(folder); notes.saveAndFlush(copy);
        for(UUID tagId:tagIds(owner,id)) links.save(new NoteTagLink(user,copy.getId(),tagId));
        return response(copy,owner);
    }

    @Transactional
    public NoteResponse atualizarTags(UUID owner,UUID id,long expected,List<UUID> requested) {
        Note note=checked(owner,id,expected); setTags(owner,note,requested); return response(note,owner);
    }

    private void setTags(UUID owner,Note note,List<UUID> requested) {
        List<UUID> ids=requested==null?List.of():requested.stream().distinct().toList();
        List<NoteTag> found=tags.findAllByUsuario_IdAndIdIn(owner,ids);
        if(found.size()!=ids.size()) throw new NoteNotFoundException();
        Set<UUID> current=new HashSet<>(tagIds(owner,note.getId()));
        if(current.equals(new HashSet<>(ids))) return;
        links.deleteAllByUsuario_IdAndNoteId(owner,note.getId());
        for(UUID tagId:ids) links.save(new NoteTagLink(note.getUsuario(),note.getId(),tagId));
        note.marcarAlteracao(); notes.flush();
    }
    private Note checked(UUID owner,UUID id,long expected) { Note n=note(owner,id); if(n.getVersao()!=expected) throw new PreconditionFailedException(); return n; }
    private Note note(UUID owner,UUID id) { return notes.findByIdAndUsuario_Id(id,owner).orElseThrow(NoteNotFoundException::new); }
    private Usuario usuario(UUID id) { return usuarios.findById(id).orElseThrow(NoteNotFoundException::new); }
    private void validarPasta(UUID owner,UUID id) { if(id!=null && folders.findByIdAndUsuario_Id(id,owner).isEmpty()) throw new NoteNotFoundException(); }
    private UUID parseUuid(JsonNode node) { try { if(!node.isTextual()) throw new IllegalArgumentException(); return UUID.fromString(node.stringValue()); } catch(Exception e) { throw new InvalidNoteContentException("O identificador da pasta é inválido."); } }
    private String cleanTitle(String title) { return title==null?"":title.strip(); }
    private String normalizeQuery(String q) { return q==null?null:q.strip(); }
    private String searchText(String title,String body) { return ((title==null?"":title)+" "+(body==null?"":body)).strip(); }
    private List<UUID> tagIds(UUID owner,UUID note) { return links.findAllByUsuario_IdAndNoteId(owner,note).stream().map(NoteTagLink::getTagId).sorted().toList(); }
    private NoteResponse response(Note n,UUID owner) { return new NoteResponse(n.getId(),n.getTitulo(),n.getPastaId(),tagIds(owner,n.getId()),n.isFavorita(),n.isFixada(),n.getArquivadaEm(),n.getExcluidaEm(),n.getVersaoFormato(),n.getDocumento(),n.getCriadoEm(),n.getAtualizadoEm(),n.getVersao()); }
    private NoteStateConflictException state(String message) { return new NoteStateConflictException(message); }
}
