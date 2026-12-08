
package com.nexus_backend.user.service;

import com.nexus_backend.user.dto.UsuarioAtualizacaoRequest;
import com.nexus_backend.user.dto.UsuarioCadastroRequest;
import com.nexus_backend.user.dto.UsuarioResponse;
import com.nexus_backend.user.model.Usuario;
import com.nexus_backend.user.repository.UsuarioRepository;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;

    public UsuarioService(
            UsuarioRepository usuarioRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public UsuarioResponse cadastrar(UsuarioCadastroRequest dados) {

        if (usuarioRepository.count() > 0) {
            throw new IllegalStateException(
                    "A configuração inicial já foi realizada."
            );
        }

        String email = normalizarEmail(dados.email());

        if (usuarioRepository.existsByEmailIgnoreCase(email)) {
            throw new IllegalArgumentException(
                    "Este email já está cadastrado."
            );
        }

        Usuario usuario = new Usuario();

        usuario.setNome(dados.nome().trim());
        usuario.setEmail(email);
        usuario.setSenha(passwordEncoder.encode(dados.senha()));
        usuario.setAtivo(true);

        Usuario salvo = usuarioRepository.save(usuario);

        return converterParaResponse(salvo);
    }

    @Transactional(readOnly = true)
    public UsuarioResponse buscarMeuPerfil(String email) {

        Usuario usuario = buscarUsuarioAtivo(email);

        return converterParaResponse(usuario);
    }

    @Transactional
    public UsuarioResponse atualizarMeuPerfil(
            String emailAtual,
            UsuarioAtualizacaoRequest dados
    ) {

        Usuario usuario = buscarUsuarioAtivo(emailAtual);

        String novoEmail = normalizarEmail(dados.email());

        boolean emailAlterado =
                !usuario.getEmail().equalsIgnoreCase(novoEmail);

        if (emailAlterado &&
                usuarioRepository.existsByEmailIgnoreCase(novoEmail)) {

            throw new IllegalArgumentException(
                    "Este email já está sendo utilizado."
            );
        }

        usuario.setNome(dados.nome().trim());
        usuario.setEmail(novoEmail);
        usuario.setFotoPerfil(dados.fotoPerfil());

        Usuario atualizado = usuarioRepository.save(usuario);

        return converterParaResponse(atualizado);
    }

    @Transactional
    public void desativarMinhaConta(String email) {

        Usuario usuario = buscarUsuarioAtivo(email);

        usuario.setAtivo(false);

        usuarioRepository.save(usuario);
    }

    @Transactional(readOnly = true)
    public Usuario buscarUsuarioAtivo(String email) {

        String emailNormalizado = normalizarEmail(email);

        Usuario usuario = usuarioRepository
                .findByEmailIgnoreCase(emailNormalizado)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Usuário não encontrado."
                ));

        if (!Boolean.TRUE.equals(usuario.getAtivo())) {
            throw new IllegalStateException(
                    "Esta conta está desativada."
            );
        }

        return usuario;
    }

    private String normalizarEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private UsuarioResponse converterParaResponse(Usuario usuario) {

        return new UsuarioResponse(
                usuario.getId(),
                usuario.getNome(),
                usuario.getEmail(),
                usuario.getFotoPerfil(),
                usuario.getAtivo(),
                usuario.getCriadoEm(),
                usuario.getAtualizadoEm()
        );
    }
}
