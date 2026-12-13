package com.nexus_backend.notes.controller;

import com.nexus_backend.notes.dto.NoteDtos.*;
import com.nexus_backend.notes.service.AuthenticatedUsuarioId;
import com.nexus_backend.notes.service.NoteOrganizationService;
import io.swagger.v3.oas.annotations.Operation;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/notes")
public class NotesOrganizationController {
    private final NoteOrganizationService service; private final AuthenticatedUsuarioId identity;
    public NotesOrganizationController(NoteOrganizationService service,AuthenticatedUsuarioId identity){this.service=service;this.identity=identity;}

    @Operation(summary="Listar pastas do usuário autenticado") @GetMapping("/folders")
    public List<NamedResponse> folders(Authentication a){return service.folders(identity.from(a));}
    @Operation(summary="Criar pasta") @PostMapping("/folders")
    public ResponseEntity<NamedResponse> createFolder(Authentication a,@Valid @RequestBody CreateNamedRequest r){NamedResponse n=service.createFolder(identity.from(a),r.name());return ResponseEntity.created(ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}").buildAndExpand(n.id()).toUri()).body(n);}
    @Operation(summary="Renomear pasta") @PatchMapping("/folders/{id}")
    public NamedResponse renameFolder(Authentication a,@PathVariable UUID id,@Valid @RequestBody UpdateNamedRequest r){return service.renameFolder(identity.from(a),id,r.name());}
    @Operation(summary="Excluir pasta sem excluir suas anotações") @DeleteMapping("/folders/{id}")
    public ResponseEntity<Void> deleteFolder(Authentication a,@PathVariable UUID id){service.deleteFolder(identity.from(a),id);return ResponseEntity.noContent().build();}

    @Operation(summary="Listar tags do usuário autenticado") @GetMapping("/tags")
    public List<NamedResponse> tags(Authentication a){return service.tags(identity.from(a));}
    @Operation(summary="Criar tag") @PostMapping("/tags")
    public ResponseEntity<NamedResponse> createTag(Authentication a,@Valid @RequestBody CreateNamedRequest r){NamedResponse n=service.createTag(identity.from(a),r.name());return ResponseEntity.created(ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}").buildAndExpand(n.id()).toUri()).body(n);}
    @Operation(summary="Renomear tag") @PatchMapping("/tags/{id}")
    public NamedResponse renameTag(Authentication a,@PathVariable UUID id,@Valid @RequestBody UpdateNamedRequest r){return service.renameTag(identity.from(a),id,r.name());}
    @Operation(summary="Excluir tag sem excluir anotações") @DeleteMapping("/tags/{id}")
    public ResponseEntity<Void> deleteTag(Authentication a,@PathVariable UUID id){service.deleteTag(identity.from(a),id);return ResponseEntity.noContent().build();}
}
