package com.nexus_backend.notes.controller;

import com.nexus_backend.notes.dto.NoteDtos.*;
import com.nexus_backend.notes.exception.PreconditionFailedException;
import com.nexus_backend.notes.exception.PreconditionRequiredException;
import com.nexus_backend.notes.service.AuthenticatedUsuarioId;
import com.nexus_backend.notes.service.NotesService;
import io.swagger.v3.oas.annotations.Operation;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/notes")
public class NotesController {
    private final NotesService service; private final AuthenticatedUsuarioId identity;
    public NotesController(NotesService service,AuthenticatedUsuarioId identity){this.service=service;this.identity=identity;}

    @Operation(summary="Listar anotações do usuário autenticado")
    @GetMapping public PageResponse<NoteSummaryResponse> list(Authentication auth,
            @RequestParam(required=false) String q,@RequestParam(required=false) UUID folderId,
            @RequestParam(required=false) UUID tagId,@RequestParam(required=false) Boolean favorite,
            @RequestParam(required=false) Boolean pinned,@RequestParam(defaultValue="active") String state,
            @RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="20") int size,
            @RequestParam(defaultValue="updatedAt") String sort,@RequestParam(defaultValue="desc") String direction) {
        return service.listar(identity.from(auth),q,folderId,tagId,favorite,pinned,state,page,size,sort,direction);
    }
    @Operation(summary="Criar anotação")
    @PostMapping public ResponseEntity<NoteResponse> create(Authentication auth,@Valid @RequestBody CreateNoteRequest request) {
        NoteResponse n=service.criar(identity.from(auth),request);
        return ResponseEntity.created(ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}").buildAndExpand(n.id()).toUri()).eTag(etag(n.version())).body(n);
    }
    @Operation(summary="Consultar anotação")
    @GetMapping("/{id}") public ResponseEntity<NoteResponse> get(Authentication auth,@PathVariable UUID id) { NoteResponse n=service.obter(identity.from(auth),id);return ResponseEntity.ok().eTag(etag(n.version())).body(n); }
    @Operation(summary="Atualizar metadados da anotação")
    @PatchMapping("/{id}") public ResponseEntity<NoteResponse> update(Authentication auth,@PathVariable UUID id,@RequestHeader(value="If-Match",required=false) String match,@RequestBody @Valid UpdateNoteRequest req) { NoteResponse n=service.atualizar(identity.from(auth),id,version(match),req);return ResponseEntity.ok().eTag(etag(n.version())).body(n); }
    @Operation(summary="Atualizar documento estruturado")
    @PutMapping("/{id}/content") public ResponseEntity<NoteResponse> content(Authentication auth,@PathVariable UUID id,@RequestHeader(value="If-Match",required=false) String match,@RequestBody @Valid UpdateContentRequest req) { NoteResponse n=service.atualizarConteudo(identity.from(auth),id,version(match),req);return ResponseEntity.ok().eTag(etag(n.version())).body(n); }
    @DeleteMapping("/{id}") public ResponseEntity<Void> trash(Authentication a,@PathVariable UUID id,@RequestHeader(value="If-Match",required=false) String m){NoteResponse n=service.lixeira(identity.from(a),id,version(m));return ResponseEntity.ok().eTag(etag(n.version())).build();}
    @PostMapping("/{id}/restore") public ResponseEntity<NoteResponse> restore(Authentication a,@PathVariable UUID id,@RequestHeader(value="If-Match",required=false) String m){NoteResponse n=service.restaurar(identity.from(a),id,version(m));return ResponseEntity.ok().eTag(etag(n.version())).body(n);}
    @PostMapping("/{id}/archive") public ResponseEntity<NoteResponse> archive(Authentication a,@PathVariable UUID id,@RequestHeader(value="If-Match",required=false) String m){NoteResponse n=service.arquivar(identity.from(a),id,version(m));return ResponseEntity.ok().eTag(etag(n.version())).body(n);}
    @PostMapping("/{id}/unarchive") public ResponseEntity<NoteResponse> unarchive(Authentication a,@PathVariable UUID id,@RequestHeader(value="If-Match",required=false) String m){NoteResponse n=service.desarquivar(identity.from(a),id,version(m));return ResponseEntity.ok().eTag(etag(n.version())).body(n);}
    @PostMapping("/{id}/duplicate") public ResponseEntity<NoteResponse> duplicate(Authentication a,@PathVariable UUID id,@RequestHeader(value="If-Match",required=false) String m){NoteResponse n=service.duplicar(identity.from(a),id,version(m));return ResponseEntity.status(HttpStatus.CREATED).eTag(etag(n.version())).body(n);}
    @DeleteMapping("/{id}/permanent") public ResponseEntity<Void> permanent(Authentication a,@PathVariable UUID id,@RequestHeader(value="If-Match",required=false) String m){service.excluirPermanentemente(identity.from(a),id,version(m));return ResponseEntity.noContent().build();}
    @PutMapping("/{id}/tags") public ResponseEntity<NoteResponse> tags(Authentication a,@PathVariable UUID id,@RequestHeader(value="If-Match",required=false) String m,@RequestBody @Valid UpdateTagsRequest req){NoteResponse n=service.atualizarTags(identity.from(a),id,version(m),req.tagIds());return ResponseEntity.ok().eTag(etag(n.version())).body(n);}

    private long version(String value){if(value==null||value.isBlank())throw new PreconditionRequiredException();try{String v=value.strip();if(v.startsWith("W/"))throw new IllegalArgumentException();if(v.startsWith("\"")&&v.endsWith("\""))v=v.substring(1,v.length()-1);return Long.parseLong(v);}catch(Exception e){throw new PreconditionFailedException();}}
    private String etag(long version){return "\""+version+"\"";}
}
