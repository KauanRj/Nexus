package com.nexus_backend.notes.service;

import com.nexus_backend.notes.dto.NoteDtos.*;
import com.nexus_backend.notes.exception.NoteNotFoundException;
import com.nexus_backend.notes.exception.NoteStateConflictException;
import com.nexus_backend.notes.exception.NoteRequestValidationException;
import com.nexus_backend.notes.model.NoteFolder;
import com.nexus_backend.notes.model.NoteTag;
import com.nexus_backend.notes.repository.NoteFolderRepository;
import com.nexus_backend.notes.repository.NoteRepository;
import com.nexus_backend.notes.repository.NoteTagLinkRepository;
import com.nexus_backend.notes.repository.NoteTagRepository;
import com.nexus_backend.user.model.Usuario;
import com.nexus_backend.user.repository.UsuarioRepository;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
public class NoteOrganizationService {
    private final NoteFolderRepository folders; private final NoteTagRepository tags;
    private final NoteRepository notes; private final NoteTagLinkRepository links;
    private final UsuarioRepository users;
    public NoteOrganizationService(NoteFolderRepository folders, NoteTagRepository tags, NoteRepository notes,
                                   NoteTagLinkRepository links, UsuarioRepository users) {
        this.folders=folders;this.tags=tags;this.notes=notes;this.links=links;this.users=users;
    }
    @Transactional public NamedResponse createFolder(UUID owner,String raw) { String name=normalize(raw); uniqueFolder(owner,name,null); NoteFolder f=new NoteFolder();f.setUsuario(user(owner));f.setNome(name);return folder(folders.saveAndFlush(f)); }
    @Transactional(readOnly=true) public List<NamedResponse> folders(UUID owner) { return folders.findAllByUsuario_IdOrderByCriadoEmAscIdAsc(owner).stream().map(this::folder).toList(); }
    @Transactional public NamedResponse renameFolder(UUID owner,UUID id,String raw) { NoteFolder f=folders.findByIdAndUsuario_Id(id,owner).orElseThrow(NoteNotFoundException::new);String name=normalize(raw);uniqueFolder(owner,name,id);if(!name.equals(f.getNome())){f.setNome(name);folders.flush();}return folder(f); }
    @Transactional public void deleteFolder(UUID owner,UUID id) { NoteFolder f=folders.findByIdAndUsuario_Id(id,owner).orElseThrow(NoteNotFoundException::new);notes.desvincularPasta(owner,id);folders.delete(f);folders.flush(); }
    @Transactional public NamedResponse createTag(UUID owner,String raw) { String name=normalize(raw);uniqueTag(owner,name,null);NoteTag t=new NoteTag();t.setUsuario(user(owner));t.setNome(name);return tag(tags.saveAndFlush(t)); }
    @Transactional(readOnly=true) public List<NamedResponse> tags(UUID owner) { return tags.findAllByUsuario_IdOrderByNomeAscIdAsc(owner).stream().map(this::tag).toList(); }
    @Transactional public NamedResponse renameTag(UUID owner,UUID id,String raw) { NoteTag t=tags.findByIdAndUsuario_Id(id,owner).orElseThrow(NoteNotFoundException::new);String name=normalize(raw);uniqueTag(owner,name,id);if(!name.equals(t.getNome())){t.setNome(name);tags.flush();}return tag(t); }
    @Transactional public void deleteTag(UUID owner,UUID id) {
        NoteTag t=tags.findByIdAndUsuario_Id(id,owner).orElseThrow(NoteNotFoundException::new);
        var noteIds=links.findAllByUsuario_IdAndTagId(owner,id).stream().map(x->x.getNoteId()).distinct().toList();
        notes.findAllByUsuario_IdAndIdIn(owner,noteIds).forEach(n->n.marcarAlteracao());
        links.deleteAllByUsuario_IdAndTagId(owner,id); tags.delete(t); notes.flush();
    }
    private String normalize(String raw) { if(raw==null || raw.isBlank())throw new NoteRequestValidationException("O nome não pode ficar vazio.");String name=raw.strip();if(name.length()>100)throw new NoteRequestValidationException("O nome excede 100 caracteres.");return name; }
    private void uniqueFolder(UUID owner,String name,UUID except) { boolean exists=folders.existsByUsuario_IdAndNomeIgnoreCase(owner,name);if(exists && (except==null || !folders.findByIdAndUsuario_Id(except,owner).map(x->x.getNome().equalsIgnoreCase(name)).orElse(false)))throw new NoteStateConflictException("Já existe uma pasta com esse nome."); }
    private void uniqueTag(UUID owner,String name,UUID except) { boolean exists=tags.existsByUsuario_IdAndNomeIgnoreCase(owner,name);if(exists && (except==null || !tags.findByIdAndUsuario_Id(except,owner).map(x->x.getNome().equalsIgnoreCase(name)).orElse(false)))throw new NoteStateConflictException("Já existe uma tag com esse nome."); }
    private Usuario user(UUID id) { return users.findById(id).orElseThrow(NoteNotFoundException::new); }
    private NamedResponse folder(NoteFolder f) { return new NamedResponse(f.getId(),f.getNome(),f.getCriadoEm(),f.getAtualizadoEm()); }
    private NamedResponse tag(NoteTag t) { return new NamedResponse(t.getId(),t.getNome(),t.getCriadoEm(),t.getAtualizadoEm()); }
}
