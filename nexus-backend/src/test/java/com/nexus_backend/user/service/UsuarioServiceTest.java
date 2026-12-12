package com.nexus_backend.user.service;

import com.nexus_backend.user.dto.UsuarioAtualizacaoRequest;
import com.nexus_backend.user.dto.UsuarioCadastroRequest;
import com.nexus_backend.user.dto.UsuarioResponse;
import com.nexus_backend.user.exception.AccountDisabledException;
import com.nexus_backend.user.exception.EmailAlreadyInUseException;
import com.nexus_backend.user.exception.InitialSetupCompletedException;
import com.nexus_backend.user.exception.UserNotFoundException;
import com.nexus_backend.user.model.Usuario;
import com.nexus_backend.user.repository.UsuarioRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UsuarioServiceTest {

    @Mock
    private UsuarioRepository usuarioRepository;
    @Mock
    private PasswordEncoder passwordEncoder;

    private UsuarioService usuarioService;

    @BeforeEach
    void setUp() {
        usuarioService = new UsuarioService(usuarioRepository, passwordEncoder);
    }

    @Test
    void cadastroInicialDeveNormalizarDadosEArmazenarSenhaCodificada() {
        UsuarioCadastroRequest request = new UsuarioCadastroRequest("  Ana Lima  ", "  ANA@NEXUS.TEST ", "senha-segura");
        when(usuarioRepository.count()).thenReturn(0L);
        when(passwordEncoder.encode("senha-segura")).thenReturn("hash-da-senha");
        when(usuarioRepository.save(any(Usuario.class))).thenAnswer(invocation -> {
            Usuario saved = invocation.getArgument(0);
            saved.setId(UUID.randomUUID());
            return saved;
        });

        UsuarioResponse response = usuarioService.cadastrar(request);

        assertEquals("Ana Lima", response.nome());
        assertEquals("ana@nexus.test", response.email());
        assertTrue(response.ativo());
        ArgumentCaptor<Usuario> captor = ArgumentCaptor.forClass(Usuario.class);
        verify(usuarioRepository).save(captor.capture());
        assertEquals("hash-da-senha", captor.getValue().getSenha());
        verify(usuarioRepository, never()).existsByEmailIgnoreCase(anyString());
    }

    @Test
    void cadastroDeveRecusarQuandoConfiguracaoInicialJaExiste() {
        when(usuarioRepository.count()).thenReturn(1L);

        InitialSetupCompletedException exception = assertThrows(InitialSetupCompletedException.class,
                () -> usuarioService.cadastrar(new UsuarioCadastroRequest("Ana", "ana@nexus.test", "senha-segura")));

        assertEquals("A configuração inicial já foi realizada.", exception.getMessage());
        verify(usuarioRepository, never()).save(any());
        verify(usuarioRepository, never()).existsByEmailIgnoreCase(anyString());
        verifyNoInteractions(passwordEncoder);
    }

    @Test
    void cadastroComContaExistenteDevePriorizarRestricaoGlobalAntesDeConsultarEmail() {
        when(usuarioRepository.count()).thenReturn(1L);

        assertThrows(InitialSetupCompletedException.class,
                () -> usuarioService.cadastrar(new UsuarioCadastroRequest("Ana", "ANA@NEXUS.TEST", "senha-segura")));

        verify(usuarioRepository, never()).save(any());
        verify(usuarioRepository, never()).existsByEmailIgnoreCase(anyString());
        verifyNoInteractions(passwordEncoder);
        verifyNoInteractions(passwordEncoder);
    }

    @Test
    void consultaDePerfilDeveNormalizarEmailERetornarUsuario() {
        Usuario usuario = usuario("ana@nexus.test", true);
        when(usuarioRepository.findByEmailIgnoreCase("ana@nexus.test")).thenReturn(Optional.of(usuario));

        UsuarioResponse response = usuarioService.buscarMeuPerfil(" ANA@NEXUS.TEST ");

        assertEquals("ana@nexus.test", response.email());
        assertEquals("Ana Lima", response.nome());
        verify(usuarioRepository).findByEmailIgnoreCase("ana@nexus.test");
    }

    @Test
    void consultaDeveFalharQuandoUsuarioNaoExisteOuEstaDesativado() {
        when(usuarioRepository.findByEmailIgnoreCase("ausente@nexus.test")).thenReturn(Optional.empty());
        assertThrows(UserNotFoundException.class, () -> usuarioService.buscarMeuPerfil("ausente@nexus.test"));

        when(usuarioRepository.findByEmailIgnoreCase("ana@nexus.test")).thenReturn(Optional.of(usuario("ana@nexus.test", false)));
        assertThrows(AccountDisabledException.class, () -> usuarioService.buscarMeuPerfil("ana@nexus.test"));
    }

    @Test
    void atualizacaoDePerfilDeveSalvarNomeEmailEFoto() {
        Usuario usuario = usuario("ana@nexus.test", true);
        when(usuarioRepository.findByEmailIgnoreCase("ana@nexus.test")).thenReturn(Optional.of(usuario));
        when(usuarioRepository.save(any(Usuario.class))).thenAnswer(invocation -> invocation.getArgument(0));

        UsuarioResponse response = usuarioService.atualizarMeuPerfil("ana@nexus.test",
                new UsuarioAtualizacaoRequest(" Ana Nova ", " ANA.NOVA@NEXUS.TEST ", "https://img.test/ana.png"));

        assertEquals("Ana Nova", response.nome());
        assertEquals("ana.nova@nexus.test", response.email());
        assertEquals("https://img.test/ana.png", response.fotoPerfil());
        verify(usuarioRepository).existsByEmailIgnoreCase("ana.nova@nexus.test");
    }

    @Test
    void atualizacaoDeveRecusarEmailEmUsoPorOutraConta() {
        when(usuarioRepository.findByEmailIgnoreCase("ana@nexus.test")).thenReturn(Optional.of(usuario("ana@nexus.test", true)));
        when(usuarioRepository.existsByEmailIgnoreCase("outra@nexus.test")).thenReturn(true);

        assertThrows(EmailAlreadyInUseException.class, () -> usuarioService.atualizarMeuPerfil("ana@nexus.test",
                new UsuarioAtualizacaoRequest("Ana", "outra@nexus.test", null)));

        verify(usuarioRepository, never()).save(any());
    }

    private static Usuario usuario(String email, boolean active) {
        Usuario usuario = new Usuario();
        usuario.setId(UUID.randomUUID());
        usuario.setNome("Ana Lima");
        usuario.setEmail(email);
        usuario.setAtivo(active);
        return usuario;
    }
}
