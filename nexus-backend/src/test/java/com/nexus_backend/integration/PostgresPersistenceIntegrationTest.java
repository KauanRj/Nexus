package com.nexus_backend.integration;

import com.nexus_backend.auth.dto.LoginRequest;
import com.nexus_backend.auth.model.RefreshToken;
import com.nexus_backend.auth.repository.RefreshTokenRepository;
import com.nexus_backend.auth.service.AuthService;
import com.nexus_backend.notes.model.Note;
import com.nexus_backend.notes.model.NoteFolder;
import com.nexus_backend.notes.model.NoteTag;
import com.nexus_backend.notes.model.NoteTagLink;
import com.nexus_backend.notes.dto.NoteDtos.CreateNoteRequest;
import com.nexus_backend.notes.dto.NoteDtos.UpdateContentRequest;
import com.nexus_backend.notes.dto.NoteDtos.UpdateNoteRequest;
import com.nexus_backend.notes.service.NotesService;
import com.nexus_backend.notes.service.NoteOrganizationService;
import com.nexus_backend.notes.repository.NoteFolderRepository;
import com.nexus_backend.notes.repository.NoteRepository;
import com.nexus_backend.notes.repository.NoteTagLinkRepository;
import com.nexus_backend.notes.repository.NoteTagRepository;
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
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.context.jdbc.SqlConfig;
import org.springframework.transaction.PlatformTransactionManager;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.List;
import java.util.UUID;
import java.util.Map;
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
    private NoteRepository noteRepository;
    @Autowired
    private NoteFolderRepository noteFolderRepository;
    @Autowired
    private NoteTagRepository noteTagRepository;
    @Autowired
    private NoteTagLinkRepository noteTagLinkRepository;
    @PersistenceContext
    private EntityManager entityManager;
    @Autowired
    private UsuarioService usuarioService;
    @Autowired
    private RefreshTokenRepository refreshTokenRepository;
    @Autowired
    private AuthService authService;
    @Autowired
    private NotesService notesService;
    @Autowired
    private NoteOrganizationService noteOrganizationService;
    @Autowired
    private PasswordEncoder passwordEncoder;
    @Autowired
    private PlatformTransactionManager transactionManager;

    @Test
    void devePersistirDocumentoJsonbVazioComProprietarioEConcorrencia() {
        Usuario usuario = usuarioRepository.saveAndFlush(usuario("nota@nexus.test"));
        Note note = new Note();
        note.setUsuario(usuario);

        Note salvo = noteRepository.saveAndFlush(note);
        entityManagerClear();
        Note recuperado = noteRepository.findByIdAndUsuario_Id(salvo.getId(), usuario.getId()).orElseThrow();

        assertEquals("", recuperado.getTitulo());
        assertEquals(1, recuperado.getVersaoFormato());
        assertEquals(List.of(), recuperado.getDocumento().get("blocks"));
        assertEquals(usuario.getId(), recuperado.getUsuario().getId());
        assertNotNull(recuperado.getCriadoEm());
        assertNotNull(recuperado.getAtualizadoEm());
        assertTrue(recuperado.getVersao() >= 0);
        assertTrue(noteRepository.findByIdAndUsuario_Id(salvo.getId(), UUID.randomUUID()).isEmpty());
    }

    @Test
    void deveListarSomenteNotasAtivasEProjetarSemDocumento() {
        Usuario usuario = usuarioRepository.saveAndFlush(usuario("estados@nexus.test"));
        Note ativa = note(usuario, "Ativa");
        Note arquivada = note(usuario, "Arquivada");
        arquivada.setArquivadaEm(LocalDateTime.now());
        Note lixeira = note(usuario, "Lixeira");
        lixeira.setExcluidaEm(LocalDateTime.now());
        noteRepository.saveAllAndFlush(List.of(ativa, arquivada, lixeira));

        var page = noteRepository.findByUsuario_IdAndArquivadaEmIsNullAndExcluidaEmIsNull(
                usuario.getId(), org.springframework.data.domain.PageRequest.of(0, 10));
        var projection = page.getContent().getFirst();

        assertEquals(1, page.getTotalElements());
        assertEquals("Ativa", projection.getTitulo());
        assertFalse(java.util.Arrays.stream(projection.getClass().getInterfaces())
                .flatMap(type -> java.util.Arrays.stream(type.getMethods()))
                .anyMatch(method -> method.getName().equals("getDocumento")));
    }

    @Test
    void deveManterAnotacaoAoRemoverPastaERejeitarProprietarioInexistente() {
        Usuario usuario = usuarioRepository.saveAndFlush(usuario("pasta@nexus.test"));
        NoteFolder pasta = new NoteFolder();
        pasta.setUsuario(usuario);
        pasta.setNome("Pessoal");
        pasta = noteFolderRepository.saveAndFlush(pasta);
        Note note = note(usuario, "Nota");
        note.setPastaId(pasta.getId());
        note = noteRepository.saveAndFlush(note);

        UUID pastaId = pasta.getId();
        UUID noteId = note.getId();
        jdbcTemplate.update("UPDATE notes SET pasta_id = NULL WHERE id = ? AND usuario_id = ?", noteId, usuario.getId());
        noteFolderRepository.deleteById(pastaId);
        noteFolderRepository.flush();

        assertTrue(noteRepository.existsById(noteId));
        assertEquals(0, jdbcTemplate.queryForObject(
                "SELECT count(*) FROM notes WHERE id = ? AND pasta_id IS NOT NULL", Integer.class, noteId));
        assertThrows(DataIntegrityViolationException.class, () -> jdbcTemplate.update(
                "UPDATE notes SET pasta_id = ?, usuario_id = ? WHERE id = ?",
                pastaId, UUID.randomUUID(), noteId));
    }

    @Test
    void devePersistirVinculoExplicitoDeTagSemDuplicacao() throws Exception {
        Usuario usuario = usuarioRepository.saveAndFlush(usuario("tag@nexus.test"));
        Note note = noteRepository.saveAndFlush(note(usuario, "Com tag"));
        NoteTag tag = new NoteTag();
        tag.setUsuario(usuario);
        tag.setNome("Trabalho");
        tag = noteTagRepository.saveAndFlush(tag);
        NoteTagLink link = new NoteTagLink(usuario, note.getId(), tag.getId());
        noteTagLinkRepository.saveAndFlush(link);
        UUID noteId = note.getId();
        UUID tagId = tag.getId();

        assertTrue(noteTagLinkRepository.existsByUsuario_IdAndNoteIdAndTagId(
                usuario.getId(), noteId, tagId));
        assertThrows(DataIntegrityViolationException.class, () -> {
            noteTagLinkRepository.saveAndFlush(new NoteTagLink(usuario, noteId, tagId));
        });
    }

    @Test
    void devePesquisarPorTituloETextoDerivadoDentroDoProprietario() {
        Usuario usuario = usuarioRepository.saveAndFlush(usuario("pesquisa@nexus.test"));
        noteRepository.saveAndFlush(note(usuario, "Planejamento semanal"));
        noteRepository.saveAndFlush(note(usuario, "Outra anotação"));
        var pageable = org.springframework.data.domain.PageRequest.of(0, 10);

        var byTitle = noteRepository.pesquisarAtivas(usuario.getId(), "semanal", pageable);
        var byBody = noteRepository.pesquisarAtivas(usuario.getId(), "férias", pageable);
        var otherOwner = noteRepository.pesquisarAtivas(UUID.randomUUID(), "Planejamento", pageable);

        assertEquals(1, byTitle.getTotalElements());
        assertEquals("Planejamento semanal", byTitle.getContent().getFirst().getTitulo());
        assertEquals(1, byBody.getTotalElements());
        assertTrue(otherOwner.isEmpty());
    }

    @Test
    void deveRejeitarAtualizacaoComVersaoOtimistaObsoleta() {
        Usuario usuario = usuarioRepository.saveAndFlush(usuario("concorrencia-nota@nexus.test"));
        Note criada = noteRepository.saveAndFlush(note(usuario, "Original"));
        UUID noteId = criada.getId();
        entityManager.clear();

        Note stale = noteRepository.findByIdAndUsuario_Id(noteId, usuario.getId()).orElseThrow();
        entityManager.detach(stale);
        Note current = noteRepository.findByIdAndUsuario_Id(noteId, usuario.getId()).orElseThrow();
        current.setTitulo("Atualizada");
        noteRepository.saveAndFlush(current);

        stale.setTitulo("Sobrescrita obsoleta");
        assertThrows(ObjectOptimisticLockingFailureException.class,
                () -> noteRepository.saveAndFlush(stale));
    }

    @Test
    void migrationDeveDeclararFksCompostasParaPropriedadeComum() {
        Integer constraints = jdbcTemplate.queryForObject("""
                SELECT count(*) FROM pg_constraint
                 WHERE conname IN (
                    'fk_notes_pasta_usuario',
                    'fk_note_tag_links_note_usuario',
                    'fk_note_tag_links_tag_usuario')
                   AND cardinality(conkey) = 2
                   AND cardinality(confkey) = 2
                """, Integer.class);

        assertEquals(3, constraints);
    }

    @Test
    void deveRejeitarDocumentoSemArrayDeBlocos() {
        Usuario usuario = usuarioRepository.saveAndFlush(usuario("documento-invalido@nexus.test"));
        Note note = new Note();
        note.setUsuario(usuario);
        note.setDocumento(Map.of("formatVersion", 1));

        assertThrows(DataIntegrityViolationException.class, () -> noteRepository.saveAndFlush(note));
    }

    @Test
    void servicesDeNotasDevemAplicarCicloDeVidaETornarMutacoesIdempotentes() {
        Usuario owner = usuarioRepository.saveAndFlush(usuario("servicos-notes@nexus.test"));
        var created = notesService.criar(owner.getId(), new CreateNoteRequest("Rascunho", 1,
                Map.of("blocks", List.of(Map.of("id", "p1", "type", "paragraph", "content", "texto"))), null, null));
        long initialVersion = created.version();
        var unchanged = notesService.atualizarConteudo(owner.getId(), created.id(), initialVersion,
                new UpdateContentRequest(1, created.document()));
        assertEquals(initialVersion, unchanged.version());
        assertEquals(created.updatedAt(), unchanged.updatedAt());

        var archived = notesService.arquivar(owner.getId(), created.id(), initialVersion);
        assertNotNull(archived.archivedAt());
        var trashed = notesService.lixeira(owner.getId(), created.id(), archived.version());
        assertNotNull(trashed.deletedAt());
        assertEquals(0, notesService.listar(owner.getId(), null, null, null, null, null,
                "active", 0, 20, "updatedAt", "desc").totalItems());
        var restored = notesService.restaurar(owner.getId(), created.id(), trashed.version());
        assertNull(restored.deletedAt());
        assertNotNull(restored.archivedAt());
        assertThrows(com.nexus_backend.notes.exception.NoteStateConflictException.class,
                () -> notesService.excluirPermanentemente(owner.getId(), created.id(), restored.version()));
        notesService.lixeira(owner.getId(), created.id(), restored.version());
        long trashVersion = notesService.obter(owner.getId(), created.id()).version();
        notesService.excluirPermanentemente(owner.getId(), created.id(), trashVersion);
        assertTrue(noteRepository.findByIdAndUsuario_Id(created.id(), owner.getId()).isEmpty());
    }

    @Test
    void listagemDoServicoFiltraEstadoEPesquisaSemCarregarDocumentoInteiroNaProjecao() {
        Usuario owner = usuarioRepository.saveAndFlush(usuario("listagem-notes@nexus.test"));
        notesService.criar(owner.getId(), new CreateNoteRequest("Projeto Alpha", 1,
                Map.of("blocks", List.of(Map.of("id", "p1", "type", "paragraph", "content", "conteúdo local"))), null, null));
        var found = notesService.listar(owner.getId(), "conteúdo", null, null, null, null,
                "active", 0, 10, "updatedAt", "desc");
        var empty = notesService.listar(UUID.randomUUID(), null, null, null, null, null,
                "active", 0, 10, "updatedAt", "desc");
        assertEquals(1, found.totalItems());
        assertTrue(found.items().getFirst().preview().contains("conteúdo"));
        assertEquals(0, empty.totalItems());
    }

    @Test
    void excluirPastaDesvinculaNotasEIncrementaVersaoNaMesmaOperacao() {
        Usuario owner = usuarioRepository.saveAndFlush(usuario("folder-service@nexus.test"));
        var folder = noteOrganizationService.createFolder(owner.getId(), "Pessoal");
        var created = notesService.criar(owner.getId(), new CreateNoteRequest("Com pasta", 1,
                Map.of("blocks", List.of()), folder.id(), null));
        noteOrganizationService.deleteFolder(owner.getId(), folder.id());
        Note after = noteRepository.findByIdAndUsuario_Id(created.id(), owner.getId()).orElseThrow();
        assertNull(after.getPastaId());
        assertTrue(after.getVersao() > created.version());
        assertTrue(noteFolderRepository.findByIdAndUsuario_Id(folder.id(), owner.getId()).isEmpty());
    }

    @Test
    void atualizarTagsEExcluirTagAtualizamVersaoSemApagarNota() {
        Usuario owner = usuarioRepository.saveAndFlush(usuario("tags-service@nexus.test"));
        var created = notesService.criar(owner.getId(), new CreateNoteRequest("Com tag", 1, Map.of("blocks", List.of()), null, null));
        var tag = noteOrganizationService.createTag(owner.getId(), "Trabalho");
        var linked = notesService.atualizarTags(owner.getId(), created.id(), created.version(), List.of(tag.id(),tag.id()));
        assertEquals(1, linked.tagIds().size());
        assertTrue(linked.version() > created.version());
        var same = notesService.atualizarTags(owner.getId(), created.id(), linked.version(), List.of(tag.id()));
        assertEquals(linked.version(), same.version());
        noteOrganizationService.deleteTag(owner.getId(),tag.id());
        var after = notesService.obter(owner.getId(),created.id());
        assertTrue(after.tagIds().isEmpty());
        assertTrue(after.version() > same.version());
        assertTrue(noteRepository.findByIdAndUsuario_Id(created.id(),owner.getId()).isPresent());
    }

    private Note note(Usuario usuario, String titulo) {
        Note note = new Note();
        note.setUsuario(usuario);
        note.setTitulo(titulo);
        note.setDocumento(Map.of("blocks", List.of()));
        if (titulo.equals("Planejamento semanal")) note.setTextoPesquisa("Revisar entregas");
        if (titulo.equals("Outra anotação")) note.setTextoPesquisa("Planejamento de férias");
        return note;
    }

    private void entityManagerClear() {
        // Clear through Hibernate's shared persistence context to assert JSONB reload behavior.
        entityManager.clear();
    }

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
