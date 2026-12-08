
package com.nexus_backend.user.controller;

import com.nexus_backend.user.dto.UsuarioAtualizacaoRequest;
import com.nexus_backend.user.dto.UsuarioCadastroRequest;
import com.nexus_backend.user.dto.UsuarioResponse;
import com.nexus_backend.user.service.UsuarioService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/users")
public class UsuarioController {

    private final UsuarioService usuarioService;

    public UsuarioController(UsuarioService usuarioService) {
        this.usuarioService = usuarioService;
    }

    @PostMapping("/setup")
    public ResponseEntity<UsuarioResponse> cadastrar(
            @Valid @RequestBody UsuarioCadastroRequest dados
    ) {

        UsuarioResponse usuario = usuarioService.cadastrar(dados);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(usuario);
    }

    @GetMapping("/me")
    public ResponseEntity<UsuarioResponse> buscarMeuPerfil(
            Authentication authentication
    ) {

        UsuarioResponse usuario = usuarioService.buscarMeuPerfil(
                authentication.getName()
        );

        return ResponseEntity.ok(usuario);
    }

    @PutMapping("/me")
    public ResponseEntity<UsuarioResponse> atualizarMeuPerfil(
            Authentication authentication,
            @Valid @RequestBody UsuarioAtualizacaoRequest dados
    ) {

        UsuarioResponse usuario = usuarioService.atualizarMeuPerfil(
                authentication.getName(),
                dados
        );

        return ResponseEntity.ok(usuario);
    }

    @DeleteMapping("/me")
    public ResponseEntity<Void> desativarMinhaConta(
            Authentication authentication
    ) {

        usuarioService.desativarMinhaConta(authentication.getName());

        return ResponseEntity.noContent().build();
    }
}
