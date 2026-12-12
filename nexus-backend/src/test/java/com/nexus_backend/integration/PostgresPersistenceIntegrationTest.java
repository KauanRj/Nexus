package com.nexus_backend.integration;

import com.nexus_backend.auth.dto.LoginRequest;
import com.nexus_backend.auth.model.RefreshToken;
import com.nexus_backend.auth.repository.RefreshTokenRepository;
import com.nexus_backend.auth.service.AuthService;
import com.nexus_backend.auth.exception.InvalidRefreshTokenException;
import com.nexus_backend.user.dto.UsuarioCadastroRequest;
import com.nexus_backend.user.dto.UsuarioResponse;
import com.nexus_backend.user.exception.InitialSetupCompletedException;
import com.nexus_backend.user.model.Usuario;
import com.nexus_backend.user.repository.UsuarioRepository;
import com.nexus_backend.user.service.UsuarioService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.context.jdbc.SqlConfig;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;

@PostgresIntegrationTest
@Transactional
@Sql(
        scripts = "/cleanup-nexus-test-db.sql",
        executionPhase = Sql.ExecutionPhase.BEFORE_TEST_METHOD,
        config = @SqlConfig(transactionMode = SqlConfig.TransactionMode.ISOLATED)
)
class PostgresPersistenceIntegrationTest {

    @Autowired
    private JdbcTemplate jdbcTemplate;
    @Autowired
    private UsuarioRepository usuarioRepository;
    @Autowired
    private UsuarioService usuarioService;
    @Autowired
    private RefreshTokenRepository refreshTokenRepository;
    @Autowired
    private AuthService authService;
    @Autowired
    private PasswordEncoder passwordEncoder;
    @Autowired
    private PlatformTransactionManager transactionManager;

    @Test
    void devePersistirEConsultarUsuarioNoPostgres() {
        UsuarioResponse created = usuarioService.cadastrar(
                new UsuarioCadastroRequest(" Integração ", " Integracao@Nexus.Test ", "senha-segura"));

        Usuario loaded = usuarioRepository.findByEmailIgnoreCase("integracao@nexus.test").orElseThrow();

        assertEquals("Integração", created.nome());
        assertEquals(created.id(), loaded.getId());
        assertNotEquals("senha-segura", loaded.getSenha());
        assertNotNull(loaded.getCriadoEm());
        assertNotNull(loaded.getAtualizadoEm());
    }

    @Test
    void loginDeveReutilizarUsuarioAutenticadoSemPermitirContaDesativada() {
        Usuario active = usuario("login@nexus.test");
        active.setSenha(passwordEncoder.encode("senha-sintetica"));
        usuarioRepository.saveAndFlush(active);

        AuthService.AuthResult result = authService.login(
                new LoginRequest("login@nexus.test", "senha-sintetica"));

        assertNotNull(result.response().accessToken());
        assertEquals(1L, refreshTokenRepository.count());

        active.setAtivo(false);
        usuarioRepository.saveAndFlush(active);
        assertThrows(DisabledException.class, () -> authService.login(
                new LoginRequest("login@nexus.test", "senha-sintetica")));
        assertEquals(1L, refreshTokenRepository.count());
    }

    @Test
    void indiceUnicoDoPostgresDeveImpedirUmaSegundaConta() {
        usuarioRepository.saveAndFlush(usuario("primeira@nexus.test"));

        assertThrows(DataIntegrityViolationException.class,
                () -> usuarioRepository.saveAndFlush(usuario("segunda@nexus.test")));
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void cadastroInicialConcorrenteDevePreservarUnicaConta() throws Exception {
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Callable<Boolean> createAccount = () -> {
                if (!start.await(5, TimeUnit.SECONDS)) {
                    throw new IllegalStateException("Início concorrente não sinalizado.");
                }
                try {
                    usuarioService.cadastrar(new UsuarioCadastroRequest(
                            "Conta concorrente", "conta-concorrente@nexus.test", "senha-segura"));
                    return true;
                } catch (InitialSetupCompletedException | DataIntegrityViolationException expectedForLosingRequest) {
                    return false;
                }
            };

            Future<Boolean> first = executor.submit(createAccount);
            Future<Boolean> second = executor.submit(createAccount);
            start.countDown();

            List<Boolean> outcomes = List.of(
                    first.get(30, TimeUnit.SECONDS),
                    second.get(30, TimeUnit.SECONDS));

            assertEquals(1, outcomes.stream().filter(Boolean::booleanValue).count());
            assertEquals(1L, usuarioRepository.count());
            assertEquals(1L, jdbcTemplate.queryForObject("SELECT count(*) FROM usuarios", Long.class));
        } finally {
            executor.shutdownNow();
            assertTrue(executor.awaitTermination(5, TimeUnit.SECONDS));
            TransactionTemplate cleanup = new TransactionTemplate(transactionManager);
            cleanup.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
            cleanup.executeWithoutResult(status -> {
                refreshTokenRepository.deleteAll();
                usuarioRepository.deleteAll();
            });
        }
    }

    @Test
    void devePersistirRotacionarExpirarERevogarRefreshTokens() {
        Usuario user = usuarioRepository.saveAndFlush(usuario("tokens@nexus.test"));
        String original = "refresh-original-integration";
        RefreshToken stored = refreshToken(original, user, LocalDateTime.now().plusDays(1), false);
        refreshTokenRepository.saveAndFlush(stored);

        AuthService.AuthResult rotated = authService.renovarTokens(original);
        RefreshToken oldFromDatabase = refreshTokenRepository.findByToken(hash(original)).orElseThrow();
        RefreshToken newFromDatabase = refreshTokenRepository.findByToken(hash(rotated.refreshToken())).orElseThrow();

        assertTrue(oldFromDatabase.getRevogado());
        assertFalse(newFromDatabase.getRevogado());
        assertEquals(user.getId(), newFromDatabase.getUsuario().getId());
        assertEquals(2L, refreshTokenRepository.count());

        authService.logout(rotated.refreshToken());
        assertTrue(refreshTokenRepository.findByToken(hash(rotated.refreshToken())).orElseThrow().getRevogado());
        assertThrows(InvalidRefreshTokenException.class,
                () -> authService.renovarTokens(rotated.refreshToken()));

        String expired = "refresh-expirado-integration";
        refreshTokenRepository.saveAndFlush(refreshToken(expired, user, LocalDateTime.now().minusSeconds(10), false));
        assertThrows(InvalidRefreshTokenException.class, () -> authService.renovarTokens(expired));
    }

    @Test
    void deveReverterEscritasQuandoTransacaoFalha() {
        TransactionTemplate requiresNew = new TransactionTemplate(transactionManager);
        requiresNew.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);

        assertThrows(IllegalStateException.class, () -> requiresNew.execute(status -> {
            usuarioRepository.saveAndFlush(usuario("rollback@nexus.test"));
            throw new IllegalStateException("forçar rollback de teste");
        }));

        assertEquals(0L, usuarioRepository.count());
        assertEquals(0L, jdbcTemplate.queryForObject("SELECT count(*) FROM usuarios", Long.class));
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void refreshConcorrenteDeveSerializarNoBloqueioPessimistaEAceitarUmaRotacao() throws Exception {
        Usuario user = usuarioRepository.saveAndFlush(usuario("concorrente@nexus.test"));
        String original = "refresh-concorrente-integration";
        refreshTokenRepository.saveAndFlush(refreshToken(original, user, LocalDateTime.now().plusDays(1), false));

        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Callable<Boolean> renewal = () -> {
                if (!start.await(5, TimeUnit.SECONDS)) {
                    throw new IllegalStateException("Início concorrente não sinalizado.");
                }
                try {
                    authService.renovarTokens(original);
                    return true;
                } catch (InvalidRefreshTokenException expectedForSecondUse) {
                    return false;
                }
            };

            Future<Boolean> first = executor.submit(renewal);
            Future<Boolean> second = executor.submit(renewal);
            start.countDown();
            List<Boolean> outcomes = List.of(first.get(20, TimeUnit.SECONDS), second.get(20, TimeUnit.SECONDS));

            assertEquals(1, outcomes.stream().filter(Boolean::booleanValue).count());
            assertTrue(refreshTokenRepository.findByToken(hash(original)).orElseThrow().getRevogado());
            assertEquals(2L, refreshTokenRepository.count());
        } finally {
            executor.shutdownNow();
            assertTrue(executor.awaitTermination(5, TimeUnit.SECONDS));
            TransactionTemplate cleanup = new TransactionTemplate(transactionManager);
            cleanup.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
            cleanup.executeWithoutResult(status -> {
                refreshTokenRepository.deleteAll();
                usuarioRepository.deleteAll();
            });
        }
    }

    private static Usuario usuario(String email) {
        Usuario user = new Usuario();
        user.setNome("Usuário de integração");
        user.setEmail(email);
        user.setSenha("hash-de-teste");
        user.setAtivo(true);
        return user;
    }

    private static RefreshToken refreshToken(
            String original,
            Usuario user,
            LocalDateTime expiration,
            boolean revoked
    ) {
        RefreshToken token = new RefreshToken();
        token.setToken(hash(original));
        token.setUsuario(user);
        token.setExpiraEm(expiration);
        token.setRevogado(revoked);
        return token;
    }

    private static String hash(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(digest);
        } catch (Exception exception) {
            throw new AssertionError(exception);
        }
    }
}
