
package com.nexus_backend.user.dto;

import java.time.LocalDateTime;
import java.util.UUID;

public record UsuarioResponse(

        UUID id,
        String nome,
        String email,
        String fotoPerfil,
        Boolean ativo,
        LocalDateTime criadoEm,
        LocalDateTime atualizadoEm

) {
}
