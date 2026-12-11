
package com.nexus_backend.user.controller;

import com.nexus_backend.user.dto.UsuarioAtualizacaoRequest;
import com.nexus_backend.user.dto.UsuarioCadastroRequest;
import com.nexus_backend.user.dto.UsuarioResponse;
import com.nexus_backend.user.service.UsuarioService;
import com.nexus_backend.shared.exception.ApiErrorDocument;

import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.Parameters;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.enums.ParameterIn;
import io.swagger.v3.oas.annotations.tags.Tag;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/users")
@Tag(name = "Usuários", description = "Configuração inicial e gerenciamento do perfil autenticado.")
public class UsuarioController {

    private final UsuarioService usuarioService;

    public UsuarioController(UsuarioService usuarioService) {
        this.usuarioService = usuarioService;
    }

    @PostMapping("/setup")
    @Operation(summary = "Configuração inicial da conta única")
    @Parameters(@Parameter(name = "X-CSRF-TOKEN", in = ParameterIn.HEADER, required = true,
            description = "Token obtido em GET /api/v1/auth/csrf."))
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Usuário inicial criado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = UsuarioResponse.class))),
            @ApiResponse(responseCode = "400", description = "Campos inválidos.",
                    content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ApiErrorDocument.class))),
            @ApiResponse(responseCode = "409", description = "Configuração já realizada ou email em uso.",
                    content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ApiErrorDocument.class)))
    })
    public ResponseEntity<UsuarioResponse> cadastrar(
            @Valid @RequestBody UsuarioCadastroRequest dados
    ) {

        UsuarioResponse usuario = usuarioService.cadastrar(dados);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(usuario);
    }

    @GetMapping("/me")
    @Operation(summary = "Consultar meu perfil")
    @SecurityRequirement(name = "bearerAuth")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Perfil do usuário autenticado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = UsuarioResponse.class))),
            @ApiResponse(responseCode = "401", description = "Autenticação necessária.",
                    content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ApiErrorDocument.class))),
            @ApiResponse(responseCode = "403", description = "Conta desativada.",
                    content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ApiErrorDocument.class))),
            @ApiResponse(responseCode = "404", description = "Usuário não encontrado.",
                    content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ApiErrorDocument.class)))
    })
    public ResponseEntity<UsuarioResponse> buscarMeuPerfil(
            Authentication authentication
    ) {

        UsuarioResponse usuario = usuarioService.buscarMeuPerfil(
                authentication.getName()
        );

        return ResponseEntity.ok(usuario);
    }

    @PutMapping("/me")
    @Operation(summary = "Atualizar meu perfil")
    @SecurityRequirement(name = "bearerAuth")
    @Parameters(@Parameter(name = "X-CSRF-TOKEN", in = ParameterIn.HEADER, required = true,
            description = "Token obtido em GET /api/v1/auth/csrf."))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Perfil atualizado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = UsuarioResponse.class))),
            @ApiResponse(responseCode = "400", description = "Campos inválidos.",
                    content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ApiErrorDocument.class))),
            @ApiResponse(responseCode = "401", description = "Autenticação necessária.",
                    content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ApiErrorDocument.class))),
            @ApiResponse(responseCode = "403", description = "Conta desativada.",
                    content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ApiErrorDocument.class))),
            @ApiResponse(responseCode = "404", description = "Usuário não encontrado.",
                    content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ApiErrorDocument.class))),
            @ApiResponse(responseCode = "409", description = "Email em uso por outra conta.",
                    content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ApiErrorDocument.class)))
    })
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
    @Operation(summary = "Desativar minha conta")
    @SecurityRequirement(name = "bearerAuth")
    @Parameters(@Parameter(name = "X-CSRF-TOKEN", in = ParameterIn.HEADER, required = true,
            description = "Token obtido em GET /api/v1/auth/csrf."))
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Conta desativada; resposta sem corpo."),
            @ApiResponse(responseCode = "401", description = "Autenticação necessária.",
                    content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ApiErrorDocument.class))),
            @ApiResponse(responseCode = "403", description = "Conta desativada.",
                    content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ApiErrorDocument.class))),
            @ApiResponse(responseCode = "404", description = "Usuário não encontrado.",
                    content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ApiErrorDocument.class)))
    })
    public ResponseEntity<Void> desativarMinhaConta(
            Authentication authentication
    ) {

        usuarioService.desativarMinhaConta(authentication.getName());

        return ResponseEntity.noContent().build();
    }
}
